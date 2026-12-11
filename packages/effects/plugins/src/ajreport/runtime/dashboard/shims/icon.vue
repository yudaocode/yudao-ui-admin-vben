<script lang="ts" setup>
/**
 * 源工程全局组件 Icon 在大屏运行时里的替身：接口不变（icon、color、size、svgClass、hoverColor），
 * 外层同源用 ElIcon，图标用 @vben/icons 的 IconifyIcon（大屏只用到 ep:* 图标，不用本地 svg-icon:）。
 */
import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElIcon } from 'element-plus';

defineOptions({ name: 'Icon' });

const props = defineProps({
  icon: { type: String, default: '' },
  color: { type: String, default: undefined },
  // 数字按 px，也可传 '1.5em'、'2rem'、'var(--x)' 等 CSS 尺寸
  size: { type: [Number, String], default: 16 },
  svgClass: { type: String, default: '' },
  // 仅传值时生效
  hoverColor: { type: String, default: undefined },
});

// 子图标字号：数字（含数字字符串）沿用 px；其它单位已由外层 ElIcon 设置，子图标用 1em 继承
const innerSize = computed(() => {
  const { size } = props;
  const numeric =
    typeof size === 'number' ||
    (size.trim() !== '' && !Number.isNaN(Number(size)));
  return numeric ? `${size}px` : '1em';
});
const hoverClass = computed(() => (props.hoverColor ? 'v-icon--hover' : ''));
const hoverStyle = computed(() =>
  props.hoverColor ? { '--icon-hover-color': props.hoverColor } : undefined,
);
</script>

<template>
  <ElIcon
    v-if="icon"
    class="v-icon"
    :class="[hoverClass]"
    :color="color"
    :size="size"
    :style="hoverStyle"
  >
    <IconifyIcon
      :icon="icon"
      class="iconify"
      :class="svgClass"
      :style="{ fontSize: innerSize, color }"
    />
  </ElIcon>
</template>

<style lang="scss">
// IconifyIcon 的 color 为内联样式，需要 !important 覆盖
.v-icon--hover:hover {
  color: var(--icon-hover-color) !important;

  svg {
    color: var(--icon-hover-color) !important;
  }
}
</style>
