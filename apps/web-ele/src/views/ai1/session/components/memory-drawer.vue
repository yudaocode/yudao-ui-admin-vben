<script lang="ts" setup>
import type { AiAgentMemoryRespVO } from '#/api/ai1/memory';

import { ref } from 'vue';

import { confirm, useVbenDrawer } from '@vben/common-ui';
import { formatDateTime } from '@vben/utils';

import { ElAlert, ElButton, ElInput, ElMessage } from 'element-plus';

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
  ElMessage.success('已清空');
  await getMemory();
}

const [Drawer, drawerApi] = useVbenDrawer({
  confirmText: '保存',
  async onConfirm() {
    if (!content.value.trim()) {
      ElMessage.warning('记忆正文不能为空；如需删除，请使用“清空”');
      return;
    }
    if (content.value.trim().length > MEMORY_MAX_LENGTH) {
      ElMessage.warning(
        `记忆正文不能超过 ${MEMORY_MAX_LENGTH} 个字符，请精简后再保存`,
      );
      return;
    }
    drawerApi.setState({ confirmLoading: true });
    try {
      await updateMemoryMy({ agentId: agentId.value!, content: content.value });
      ElMessage.success('保存成功');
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
    <div v-loading="loading" class="flex h-full flex-col">
      <ElAlert
        type="info"
        show-icon
        :closable="false"
        class="mb-3"
        title="长期记忆由历史对话定期归档生成，对话时会作为背景信息提供给 Agent。你可以修改或清空。"
      />
      <ElInput
        v-model="content"
        type="textarea"
        resize="none"
        :rows="18"
        :maxlength="MEMORY_MAX_LENGTH"
        show-word-limit
        placeholder="暂无长期记忆，可直接填写，例如：## 用户画像&#10;- 后端工程师"
      />
      <div v-if="memory?.updateTime" class="mt-2 text-xs text-muted-foreground">
        最近更新：{{ formatDateTime(memory.updateTime) }}
      </div>
    </div>
    <template #prepend-footer>
      <ElButton
        type="danger"
        plain
        :disabled="loading || !memory"
        @click="handleClear"
      >
        清空
      </ElButton>
    </template>
  </Drawer>
</template>
