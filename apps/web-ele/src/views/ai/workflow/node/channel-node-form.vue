<!-- AI 工作流：渠道消息节点配置。往消息渠道（飞书、钉钉、企业微信、邮件等）推送一条消息 -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '#/api/ai/channel';

import { computed, onMounted, ref } from 'vue';

import { AiWorkflowNodeTypeEnum, DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';

import { ElForm, ElFormItem, ElInput, ElInputNumber } from 'element-plus';

import { getSimpleChannelList } from '#/api/ai/channel';
import { ChannelSelect } from '#/views/ai/channel/components';
import { WORKFLOW_TOOL_TIMEOUTS } from '#/views/ai/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowChannelNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const emit = defineEmits<{
  resourceName: [id: number, name: string]; // 选择了消息渠道：用于画布的节点摘要
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const timeout = WORKFLOW_TOOL_TIMEOUTS[AiWorkflowNodeTypeEnum.CHANNEL]!;
const channels = ref<AiChannelRespVO[]>([]);
const loading = ref(false);
const focusedField = ref<'content' | 'title'>('content');
const channelOptions = computed(() =>
  channels.value.map((item) => ({
    id: item.id,
    name: `${item.name}（${getDictLabel(DICT_TYPE.AI_CHANNEL_TYPE, item.type)}）`,
  })),
); // 渠道选项：名称后带渠道类型

/** 选择消息渠道：回传名称 */
function handleChannelChange() {
  const channel = channels.value.find(
    (item) => item.id === config.value.channelId,
  );
  if (channel) {
    emit('resourceName', channel.id, channel.name);
  }
}

/** 点击变量：追加到最近聚焦的标题或内容 */
function handleInsert(reference: string) {
  const field = focusedField.value;
  config.value[field] = (config.value[field] || '') + reference;
}

/** 初始化 */
onMounted(async () => {
  loading.value = true;
  try {
    channels.value = await getSimpleChannelList();
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <ElForm label-position="top">
    <ElFormItem label="消息渠道" required>
      <ChannelSelect
        v-model="config.channelId"
        placeholder="请选择消息渠道"
        :loading="loading"
        data-testid="workflow-channel-select"
        @change="handleChannelChange"
        :options="channelOptions"
      />
      <div class="text-muted-foreground mt-1 text-xs leading-[18px]">
        列出你自己的、已启用的消息渠道；运行时按发起用户校验，其他人运行这个工作流时不能使用你的渠道
      </div>
    </ElFormItem>
    <ElFormItem label="标题">
      <ElInput
        v-model="config.title"
        placeholder="可选，例如：{{start.title}}"
        :maxlength="200"
        @focus="focusedField = 'title'"
      />
    </ElFormItem>
    <ElFormItem label="消息内容" required>
      <ElInput
        type="textarea"
        v-model="config.content"
        :rows="6"
        placeholder="例如：{{llm_1.text}}"
        @focus="focusedField = 'content'"
      />
    </ElFormItem>
    <ElFormItem label="超时（秒）">
      <ElInputNumber
        controls-position="right"
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :placeholder="`默认 ${timeout.default}`"
      />
    </ElFormItem>
    <div class="text-muted-foreground text-xs leading-[18px]">
      推送失败时节点失败，不重试；输出：<code v-pre>{{
        节点编号.success
      }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
