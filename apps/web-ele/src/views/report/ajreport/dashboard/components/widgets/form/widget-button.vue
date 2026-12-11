<!-- 大屏按钮组件的界面（运行时 components/widgets/form/widgetButton.vue 算好样式、处理点击后的联动） -->
<script lang="ts" setup>
import type { CSSProperties, PropType } from 'vue';

import { ElButton } from 'element-plus';

defineOptions({ name: 'AjWidgetButtonView' });

defineProps({
  text: { type: String, default: '' },
  buttonStyle: { type: Object as PropType<CSSProperties>, default: () => ({}) },
});
const emit = defineEmits<{ click: [] }>();
</script>

<template>
  <ElButton :style="buttonStyle" @click="emit('click')">
    {{ text }}
  </ElButton>
</template>
