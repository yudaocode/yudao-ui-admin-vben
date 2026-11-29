<script lang="ts" setup>
import { formatTokenCount } from '#/views/ai1/utils/format';

/** AI 本次生成的 Token 用量：直接展示业务快照，未知显示未取得，真实 0 显示 0 */
defineOptions({ name: 'AiTokenUsage' });

defineProps<{
  inputTokens?: null | number; // 输入 Token，未知为 null
  outputTokens?: null | number; // 输出 Token，未知为 null
  pending?: boolean; // 是否仍在生成中，生成中快照未完整，不展示
  totalTokens?: null | number; // 合计 Token，未知为 null
}>();
</script>

<template>
  <span
    v-if="!pending"
    class="whitespace-nowrap text-xs font-normal text-muted-foreground"
  >
    输入 {{ formatTokenCount(inputTokens) }} · 输出
    {{ formatTokenCount(outputTokens) }} · 合计
    {{ formatTokenCount(totalTokens) }} Token
  </span>
</template>
