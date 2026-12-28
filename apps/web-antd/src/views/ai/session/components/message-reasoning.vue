<!-- AI 会话消息的思考过程：思考时展开，结束后自动收起一次，之后由用户点击切换 -->
<script lang="ts" setup>
import { ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

defineOptions({ name: 'AiSessionMessageReasoning' });

const props = withDefaults(
  defineProps<{
    active?: boolean; // 是否正在思考
    reasoning?: string; // 思考过程
  }>(),
  { reasoning: '', active: false },
);

const expanded = ref(props.active); // 当前是否展开；历史消息默认收起

/** 思考结束时，自动收起一次 */
watch(
  () => props.active,
  (active) => {
    if (!active) {
      expanded.value = false;
    }
  },
);
</script>

<template>
  <div v-if="reasoning">
    <button
      type="button"
      class="session-process-toggle"
      :aria-expanded="expanded"
      @click="expanded = !expanded"
    >
      <IconifyIcon
        icon="lucide:chevron-right"
        class="mr-1 size-3 transition-transform duration-200"
        :class="{ 'rotate-90': expanded }"
      />
      {{ active ? '思考中' : '思考过程' }}
    </button>
    <div
      v-show="expanded"
      class="session-process-detail whitespace-pre-wrap break-words"
      v-text="reasoning"
    ></div>
  </div>
</template>
