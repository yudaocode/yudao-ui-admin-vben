<script lang="ts" setup>
import type { InfraSseApi } from '#/api/infra/sse';

import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

import { useAccess } from '@vben/access';
import { DocAlert, Page } from '@vben/common-ui';
import { useAccessStore } from '@vben/stores';
import { formatDate } from '@vben/utils';

import {
  Badge,
  Button,
  Card,
  Divider,
  Empty,
  Input,
  InputAdornment,
  Tag,
  Textarea,
} from 'tdesign-vue-next';

import { message } from '#/adapter/tdesign';
import { closeSseConnection, getSseConfig, sendSseDemo } from '#/api/infra/sse';

type StatusLevel = 'danger' | 'info' | 'success' | 'warning';

interface SseEvent {
  id: number;
  type: string;
  text: string;
  time: number;
  duplicate?: boolean;
}

const CLIENT_ID_KEY = 'yudao.sse.client-id'; // 每个标签页一个 clientId，保存在 sessionStorage
const MAX_EVENTS = 200; // 事件流最多保留条数
const MAX_EVENT_IDS = 100; // 前端去重最多记录的 eventId 数

type TagType = 'danger' | 'default' | 'primary' | 'success' | 'warning';

const TAG_MAP: Record<StatusLevel, TagType> = {
  danger: 'danger',
  info: 'primary',
  success: 'success',
  warning: 'warning',
};

const CLOSE_REASON_TEXT: Record<string, string> = {
  CLIENT_CLOSE: '客户端主动关闭',
  REPLACED: '同一客户端在别处重新连接，当前连接被替换',
  SHUTDOWN: '服务端正在重启',
  TOKEN_INVALID: '登录令牌已失效',
};

const { hasAccessByCodes } = useAccess();
const accessStore = useAccessStore();

/** 获取（或生成）当前标签页的 clientId，格式 [A-Za-z0-9_-]{1,64} */
function getClientId() {
  const saved = sessionStorage.getItem(CLIENT_ID_KEY);
  if (saved && /^[\w-]{1,64}$/.test(saved)) {
    return saved;
  }
  const id = `sse-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  sessionStorage.setItem(CLIENT_ID_KEY, id);
  return id;
}

const sseConfig = ref<InfraSseApi.SseConfig>();
const ssePath = computed(() => sseConfig.value?.ssePath || '/infra/sse');
const clientId = getClientId();
const connectionId = ref('');
const status = ref<'closed' | 'connecting' | 'open' | 'reconnecting'>('closed');
const events = ref<SseEvent[]>([]);
const recentEventIds: string[] = [];
let eventSeq = 0;
let source: EventSource | undefined;

const isActive = computed(() => status.value !== 'closed');
const statusMeta = computed<{ level: StatusLevel; text: string }>(() => {
  switch (status.value) {
    case 'connecting': {
      return { level: 'info', text: '连接中' };
    }
    case 'open': {
      return { level: 'success', text: '已连接' };
    }
    case 'reconnecting': {
      return { level: 'warning', text: '重连中' };
    }
    default: {
      return { level: 'danger', text: '未连接' };
    }
  }
});
const statusTag = computed(() => TAG_MAP[statusMeta.value.level]);
const statusHint = computed(() => {
  switch (status.value) {
    case 'connecting': {
      return '正在建立连接…';
    }
    case 'open': {
      return '连接已建立，可以发送测试事件';
    }
    case 'reconnecting': {
      return '连接中断，EventSource 正在自动重连…';
    }
    default: {
      return '连接未建立，开启连接后才能接收事件';
    }
  }
}); // 连接操作区的状态说明

/** 展示用的服务地址，token 只显示首尾 4 位 */
const serverUrl = computed(() => {
  const token = (accessStore.refreshToken as string) || '';
  const masked =
    token.length > 8 ? `${token.slice(0, 4)}****${token.slice(-4)}` : '****';
  return `${import.meta.env.VITE_BASE_URL}${ssePath.value}/connect?clientId=${clientId}&token=${masked}`;
});

/** 追加事件，最新在前 */
function pushEvent(type: string, text: string, duplicate = false) {
  events.value.unshift({
    id: ++eventSeq,
    type,
    text,
    time: Date.now(),
    duplicate,
  });
  if (events.value.length > MAX_EVENTS) {
    events.value.length = MAX_EVENTS;
  }
}

function safeParse<T = any>(text?: string): T | undefined {
  try {
    return text ? (JSON.parse(text) as T) : undefined;
  } catch {
    return undefined;
  }
}

/** 本地关闭 EventSource 并重置状态 */
function closeSource() {
  source?.close();
  source = undefined;
  connectionId.value = '';
  status.value = 'closed';
}

/** 处理业务事件：demo-sse-test、notice-push */
function handleBusinessEvent(name: string, event: MessageEvent) {
  const payload = safeParse<{ content?: string; eventId?: string }>(event.data);
  if (!payload) {
    pushEvent(name, `无法解析事件：${event.data}`);
    return;
  }
  const content = safeParse(payload.content) ?? {};
  let text: string;
  if (name === 'demo-sse-test') {
    text = `【${content.single ? '单发' : '群发'}】用户编号(${content.fromUserId})：${content.text}`;
  } else if (name === 'notice-push') {
    text = `【系统通知】：${content.title}`;
  } else {
    text = event.data;
  }
  // 同一 eventId 前端去重
  const eventId = payload.eventId;
  if (eventId) {
    if (recentEventIds.includes(eventId)) {
      pushEvent(name, text, true);
      return;
    }
    recentEventIds.push(eventId);
    if (recentEventIds.length > MAX_EVENT_IDS) {
      recentEventIds.shift();
    }
  }
  pushEvent(name, text);
}

/** 发起 SSE 连接 */
function connect() {
  // 使用 refreshToken，而不使用 accessToken 的原因：EventSource 无法方便的刷新访问令牌
  const token = accessStore.refreshToken as string;
  if (!token) {
    message.error('未获取到登录令牌，请重新登录');
    return;
  }
  closeSource();
  const url = `${import.meta.env.VITE_BASE_URL}${ssePath.value}/connect?clientId=${clientId}&token=${encodeURIComponent(token)}`;
  const current = new EventSource(url);
  source = current;
  status.value = 'connecting';

  current.addEventListener('open', () => {
    if (source === current) {
      status.value = 'open';
    }
  });
  current.addEventListener('connected', (event) => {
    if (source !== current) {
      return;
    }
    const data = safeParse<{ connectionId?: string }>(
      (event as MessageEvent).data,
    );
    connectionId.value = data?.connectionId || '';
    status.value = 'open';
    pushEvent('connected', `连接成功，connectionId：${connectionId.value}`);
  });
  current.addEventListener('close', (event) => {
    if (source !== current) {
      return;
    }
    const data = safeParse<{
      message?: string;
      reason?: string;
      reconnect?: boolean;
    }>((event as MessageEvent).data);
    const reasonText =
      data?.message ||
      CLOSE_REASON_TEXT[data?.reason || ''] ||
      data?.reason ||
      '服务端关闭连接';
    pushEvent('close', reasonText);
    if (data?.reconnect === false) {
      // 服务端明确不允许重连：必须主动关闭，否则浏览器会一直自动重连
      current.close();
      closeSource();
      message.warning(reasonText);
    } else {
      status.value = 'reconnecting';
    }
  });
  current.addEventListener('demo-sse-test', (event) => {
    if (source !== current) {
      return;
    }
    handleBusinessEvent('demo-sse-test', event as MessageEvent);
  });
  current.addEventListener('notice-push', (event) => {
    if (source !== current) {
      return;
    }
    handleBusinessEvent('notice-push', event as MessageEvent);
  });
  // 兜底：未命名事件
  current.addEventListener('message', (event) => {
    if (source === current) {
      pushEvent('message', event.data);
    }
  });
  current.addEventListener('error', () => {
    if (source !== current) {
      return;
    }
    if (current.readyState === EventSource.CLOSED) {
      // 非 200 响应，浏览器不会再重连
      current.close();
      closeSource();
      pushEvent('error', '连接已关闭');
      message.error('SSE 连接失败，请检查登录状态或服务端是否开启 SSE');
    } else {
      status.value = 'reconnecting';
    }
  });
}

/** 手动关闭连接：先本地关闭，再通知服务端 */
async function handleClose() {
  const id = connectionId.value;
  closeSource();
  pushEvent('close', '已手动关闭连接');
  if (!id) {
    return;
  }
  try {
    await closeSseConnection(id, ssePath.value);
  } catch {
    // 通知服务端失败不影响本地关闭
  }
}

/** 发送测试事件 */
const sendText = ref('');
const sending = ref(false);
async function handleSend() {
  const text = sendText.value.trim();
  if (!text) {
    message.warning('消息内容不能为空');
    return;
  }
  sending.value = true;
  try {
    const eventId = await sendSseDemo({ text });
    message.success(`发送成功，事件编号：${eventId}`);
    sendText.value = '';
  } finally {
    sending.value = false;
  }
}

/** 清空事件流 */
function handleClear() {
  events.value = [];
}

onMounted(async () => {
  try {
    sseConfig.value = await getSseConfig();
  } catch (error) {
    console.error(error);
  }
});

onBeforeUnmount(() => {
  source?.close();
  source = undefined;
});
</script>

<template>
  <Page>
    <template #doc>
      <DocAlert title="SSE 实时推送" url="https://doc.iocoder.cn/sse/" />
    </template>

    <div class="mt-4 flex flex-col gap-4 md:flex-row">
      <!-- 左侧：建立连接、发送测试事件 -->
      <Card :bordered="false" class="w-full md:w-1/2">
        <template #title>
          <div class="flex items-center">
            <Badge
              dot
              :count="1"
              :color="status === 'open' ? 'green' : 'red'"
            />
            <span class="ml-2 text-lg font-medium">连接管理</span>
          </div>
        </template>
        <div class="mb-4 flex items-center rounded-lg p-3">
          <span class="mr-4 font-medium">连接状态:</span>
          <Tag :theme="statusTag" class="px-3 py-1">{{ statusMeta.text }}</Tag>
          <span v-if="connectionId" class="ml-4 text-xs text-gray-500">
            connectionId：{{ connectionId }}
          </span>
        </div>
        <InputAdornment class="mb-3 w-full">
          <template #prepend>
            <span class="text-gray-600">服务地址</span>
          </template>
          <Input :value="serverUrl" disabled class="rounded-md" size="large" />
        </InputAdornment>
        <!-- 连接操作：左侧状态说明，右侧操作按钮 -->
        <div
          class="mb-6 flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2"
        >
          <span class="text-sm text-muted-foreground">{{ statusHint }}</span>
          <div class="flex shrink-0 gap-2">
            <Button
              theme="primary"
              :disabled="isActive"
              :loading="status === 'connecting'"
              @click="connect"
            >
              开启连接
            </Button>
            <Button theme="danger" :disabled="!isActive" @click="handleClose">
              关闭连接
            </Button>
          </div>
        </div>

        <Divider>
          <span class="text-gray-500">测试事件</span>
        </Divider>

        <Textarea
          v-model="sendText"
          :autosize="{ minRows: 3, maxRows: 6 }"
          class="border-1 rounded-lg"
          placeholder="请输入要发送的测试事件内容..."
        />
        <Button
          v-if="hasAccessByCodes(['infra:sse:send'])"
          :disabled="status !== 'open'"
          :loading="sending"
          block
          class="mt-4"
          theme="primary"
          size="large"
          @click="handleSend"
        >
          发送测试事件
        </Button>
      </Card>

      <!-- 右侧：事件流 -->
      <Card :bordered="false" class="w-full md:w-1/2">
        <template #title>
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <span class="text-lg font-medium">事件流</span>
              <Tag v-if="events.length > 0" class="ml-2">
                {{ events.length }} 条
              </Tag>
            </div>
            <Button size="small" @click="handleClear">清空</Button>
          </div>
        </template>
        <div class="h-96 overflow-auto rounded-lg p-2">
          <Empty v-if="events.length === 0" description="暂无事件" />
          <div v-else class="space-y-3">
            <div
              v-for="item in events"
              :key="item.id"
              class="rounded-lg p-3 shadow-sm"
            >
              <div class="mb-1 flex items-center justify-between">
                <div class="flex items-center">
                  <Tag>{{ item.type }}</Tag>
                  <Tag v-if="item.duplicate" class="ml-1" theme="warning">
                    已去重
                  </Tag>
                </div>
                <span class="text-xs text-gray-400">
                  {{ formatDate(item.time) }}
                </span>
              </div>
              <div class="mt-2 break-all text-gray-800">{{ item.text }}</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  </Page>
</template>
