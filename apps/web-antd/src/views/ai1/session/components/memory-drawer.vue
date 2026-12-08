<script lang="ts" setup>
import type { AiAgentMemoryRespVO } from '#/api/ai1/memory';

import { ref } from 'vue';

import { confirm, useVbenDrawer } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import { Alert, Button, Input, message, Spin } from 'ant-design-vue';

import { clearMemoryMy, getMemoryMy, updateMemoryMy } from '#/api/ai1/memory';

/** AI 会话：我的长期记忆 */
defineOptions({ name: 'AiSessionMemoryDrawer' });

const MEMORY_MAX_LENGTH = 2000; // 记忆正文长度上限，与后端 @Size 一致

const agentId = ref<number>(); // Agent 编号
const loading = ref(false); // 加载中
const memory = ref<AiAgentMemoryRespVO>(); // 长期记忆
const content = ref(''); // 编辑中的正文

/** 加载长期记忆 */
async function getMemory() {
  loading.value = true;
  try {
    memory.value = (await getMemoryMy(agentId.value!)) || undefined;
    content.value = memory.value?.content || '';
  } finally {
    loading.value = false;
  }
}

/** 清空：已有对话不会再被归档 */
async function handleClear() {
  await confirm('清空后，已有对话不会再被归档为记忆，确认清空？');
  await clearMemoryMy(agentId.value!);
  message.success('已清空');
  await getMemory();
}

const [Drawer, drawerApi] = useVbenDrawer({
  confirmText: '保存',
  async onConfirm() {
    if (!content.value.trim()) {
      message.warning('记忆正文不能为空；如需删除，请使用“清空”');
      return;
    }
    if (content.value.trim().length > MEMORY_MAX_LENGTH) {
      message.warning(
        `记忆正文不能超过 ${MEMORY_MAX_LENGTH} 个字符，请精简后再保存`,
      );
      return;
    }
    drawerApi.setState({ confirmLoading: true });
    try {
      await updateMemoryMy({ agentId: agentId.value!, content: content.value });
      message.success('保存成功');
      await getMemory();
    } finally {
      drawerApi.setState({ confirmLoading: false });
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      memory.value = undefined;
      content.value = '';
      return;
    }
    const data = drawerApi.getData() as undefined | { agentId: number };
    if (!data?.agentId) {
      return;
    }
    agentId.value = data.agentId;
    await getMemory();
  },
});
</script>

<template>
  <Drawer title="长期记忆" class="w-[480px]">
    <Spin :spinning="loading" wrapper-class-name="h-full">
      <div class="flex h-full flex-col">
        <Alert
          type="info"
          show-icon
          class="mb-3"
          message="长期记忆由历史对话定期归档生成，对话时会作为背景信息提供给 Agent。你可以修改或清空。"
        />
        <Input.TextArea
          v-model:value="content"
          :rows="18"
          :maxlength="MEMORY_MAX_LENGTH"
          show-count
          class="!resize-none"
          placeholder="暂无长期记忆，可直接填写，例如：## 用户画像&#10;- 后端工程师"
        />
        <div
          v-if="memory?.updateTime"
          class="mt-2 text-xs text-muted-foreground"
        >
          最近更新：{{ formatDateTime(memory.updateTime) }}
        </div>
      </div>
    </Spin>
    <template #prepend-footer>
      <Button danger :disabled="loading || !memory" @click="handleClear">
        清空
      </Button>
    </template>
  </Drawer>
</template>
