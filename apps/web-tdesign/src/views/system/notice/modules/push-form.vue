<script lang="ts" setup>
import type { InfraSseApi } from '#/api/infra/sse';
import type { SystemNoticeApi } from '#/api/system/notice';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Radio, RadioGroup } from 'tdesign-vue-next';

import { message } from '#/adapter/tdesign';
import { getSseConfig } from '#/api/infra/sse';
import { pushNotice } from '#/api/system/notice';
import { $t } from '#/locales';

const PUSH_MODE_KEY = 'yudao.push.mode'; // 记住上次选择的推送方式

type PushTransport = 'SSE' | 'WEBSOCKET';

/** 推送方式 */
const PUSH_MODES: {
  description: string;
  docText: string;
  docUrl: string;
  label: string;
  value: PushTransport;
}[] = [
  {
    description:
      '全双工长连接，适合双向通信和在线交互，使用 ping/pong 保持连接。',
    docText: 'WebSocket 文档',
    docUrl: 'https://doc.iocoder.cn/websocket/',
    label: 'WebSocket 推送',
    value: 'WEBSOCKET',
  },
  {
    description:
      '基于 HTTP 的服务端单向推送，适合通知类消息，EventSource 按 retry 自动重连。',
    docText: 'SSE 文档',
    docUrl: 'https://doc.iocoder.cn/sse/', // SSE 文档待发布，发布后确认路径
    label: 'SSE 推送',
    value: 'SSE',
  },
];

/** 校验推送方式，只接受 WEBSOCKET、SSE */
function parsePushTransport(value: null | string): PushTransport | undefined {
  return value === 'WEBSOCKET' || value === 'SSE' ? value : undefined;
}

const notice = ref<SystemNoticeApi.Notice>();
const transport = ref<PushTransport>('WEBSOCKET');
const getTitle = computed(() => `推送公告：${notice.value?.title ?? ''}`);

/** 计算默认推送方式：优先上次选择的方式；该方式未开启、另一种已开启时，改为另一种 */
function resolveDefaultTransport(
  config?: InfraSseApi.SseConfig,
): PushTransport {
  const last =
    parsePushTransport(localStorage.getItem(PUSH_MODE_KEY)) || 'WEBSOCKET';
  const other = last === 'SSE' ? 'WEBSOCKET' : 'SSE';
  const enabled = {
    SSE: config?.sseEnabled === true,
    WEBSOCKET: config?.websocketEnabled === true,
  };
  return !enabled[last] && enabled[other] ? other : last;
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!notice.value?.id) {
      return;
    }
    modalApi.lock();
    try {
      await pushNotice(notice.value.id, transport.value);
      localStorage.setItem(PUSH_MODE_KEY, transport.value);
      await modalApi.close();
      message.success($t('ui.actionMessage.operationSuccess'));
    } catch (error) {
      // 推送失败时，错误提示由 requestClient 统一处理，保持弹窗打开以便重试
      console.error(error);
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      notice.value = undefined;
      return;
    }
    notice.value = modalApi.getData() as SystemNoticeApi.Notice;
    modalApi.lock();
    try {
      // 配置只用于选择默认推送方式；读取失败时由 requestClient 统一提示
      let config: InfraSseApi.SseConfig | undefined;
      try {
        config = await getSseConfig();
      } catch (error) {
        console.error(error);
      }
      transport.value = resolveDefaultTransport(config);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[520px]">
    <div class="mx-4 mb-3 mt-2 text-sm text-gray-500">
      推送方式只影响本次通知的接收通道，客户端需要已建立对应协议的连接。
    </div>
    <RadioGroup
      v-model="transport"
      class="mx-4 flex flex-col items-stretch gap-3"
    >
      <div
        v-for="item in PUSH_MODES"
        :key="item.value"
        class="cursor-pointer rounded-md border p-3"
        :class="transport === item.value ? 'border-primary' : 'border-border'"
        @click="transport = item.value"
      >
        <div class="flex items-center justify-between gap-3">
          <Radio :value="item.value">
            <span class="font-medium">{{ item.label }}</span>
          </Radio>
          <a
            class="shrink-0 text-xs text-primary"
            :href="item.docUrl"
            rel="noopener noreferrer"
            target="_blank"
            @click.stop
          >
            {{ item.docText }}
          </a>
        </div>
        <div class="ml-6 mt-1 text-xs text-gray-500">
          {{ item.description }}
        </div>
      </div>
    </RadioGroup>
  </Modal>
</template>
