<script lang="ts" setup>
import type { AiSessionMessageApi } from '#/api/ai1/session/message';

import { computed, ref } from 'vue';

import { AiSessionMessageStatusEnum, AiToolCallStatusEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElButton, ElMessage, ElTag } from 'element-plus';

import { stopSessionMessageMy } from '#/api/ai1/session/message';
import { getSessionMessageStatusInfo } from '#/views/ai1/utils/session';

import SessionSubAgentDrawer from './sub-agent-drawer.vue';

/** AI 会话消息的子 Agent：call_agent 的调用卡片，或后台子 Agent 的结束通知；可下钻查看只读子会话，后台运行中可停止 */
defineOptions({ name: 'AiSessionMessageSubAgent' });

const props = defineProps<{
  notice?: AiSessionMessageApi.SessionMessageNotice; // 后台子 Agent 的结束通知
  toolCall?: AiSessionMessageApi.SessionMessageToolCall; // call_agent 的调用
}>();

const subAgent = computed(() => props.toolCall?.subAgent);
const sessionId = computed(
  () => props.notice?.sessionId ?? subAgent.value?.sessionId,
);
const agentName = computed(
  () =>
    props.notice?.agentName ??
    subAgent.value?.agentName ??
    props.toolCall?.input?.subagent_type ??
    '-',
);
const description = computed(
  () =>
    props.notice?.description ??
    (props.toolCall?.input?.description as string | undefined),
);
const background = computed(
  () => !props.notice && !!subAgent.value?.background,
);

/** 子会话的状态：通知、已补齐的状态优先；流式接收期间按工具状态推断 */
const status = computed<number | undefined>(() => {
  if (props.notice) {
    return props.notice.status;
  }
  if (subAgent.value?.status !== undefined && subAgent.value.status !== null) {
    return subAgent.value.status;
  }
  switch (props.toolCall?.status) {
    case AiToolCallStatusEnum.FAILED: {
      return AiSessionMessageStatusEnum.FAILED;
    }
    case AiToolCallStatusEnum.RUNNING: {
      return AiSessionMessageStatusEnum.GENERATING;
    }
    case AiToolCallStatusEnum.SUCCESS: {
      // 后台执行时，工具成功只代表已启动
      return background.value
        ? AiSessionMessageStatusEnum.GENERATING
        : AiSessionMessageStatusEnum.SUCCESS;
    }
    default: {
      return undefined;
    }
  }
});

/** 状态展示：按字典；没有状态时为结果未知 */
const statusInfo = computed(
  () =>
    getSessionMessageStatusInfo(status.value) ?? {
      label: '结果未知',
      color: 'var(--el-color-warning)',
    },
);

/** 只有后台子 Agent 可以单独停止；同步子 Agent 随上层回复停止 */
const stoppable = computed(
  () =>
    background.value &&
    !!subAgent.value?.messageId &&
    status.value === AiSessionMessageStatusEnum.GENERATING,
);

const stopping = ref(false); // 是否正在停止

/** 停止后台子 Agent：只停止这一条，结果以通知回到上层；失败原因已由请求拦截器提示 */
async function handleStop() {
  stopping.value = true;
  try {
    await stopSessionMessageMy(subAgent.value!.messageId);
    ElMessage.success('已请求停止');
  } catch {
    // 失败提示由请求拦截器给出，这里不重复提示
  } finally {
    stopping.value = false;
  }
}

const drawerRef = ref<InstanceType<typeof SessionSubAgentDrawer>>(); // 子会话抽屉

/** 查看只读子会话 */
function handleView() {
  drawerRef.value?.open(
    sessionId.value!,
    `${agentName.value}${description.value ? ` · ${description.value}` : ''}`,
  );
}
</script>

<template>
  <div
    class="rounded-md border border-solid border-border bg-accent/40 px-2.5 py-1.5 text-[13px] text-muted-foreground"
  >
    <div class="flex items-center gap-1.5">
      <IconifyIcon
        icon="lucide:workflow"
        class="size-3.5 flex-shrink-0 text-primary"
      />
      <span class="flex-shrink-0 font-medium text-foreground/80">
        {{ notice ? '后台结果' : '子 Agent' }} · {{ agentName }}
      </span>
      <span
        v-if="description"
        class="min-w-0 truncate"
        :title="description"
      >
        {{ description }}
      </span>
      <ElTag v-if="background" type="info" class="flex-shrink-0">后台</ElTag>
      <span class="flex-shrink-0" :style="{ color: statusInfo.color }">
        {{ statusInfo.label }}
      </span>
      <span class="flex-1"></span>
      <ElButton
        v-if="stoppable"
        type="danger"
        link
        size="small"
        :loading="stopping"
        @click="handleStop"
      >
        停止
      </ElButton>
      <ElButton
        v-if="sessionId"
        type="primary"
        link
        size="small"
        class="!ml-0"
        @click="handleView"
      >
        查看
      </ElButton>
    </div>
    <div v-if="toolCall?.error" class="mt-1 break-words text-destructive">
      {{ toolCall.error }}
    </div>
    <SessionSubAgentDrawer ref="drawerRef" />
  </div>
</template>
