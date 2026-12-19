<script lang="ts" setup>
/**
 * 源工程全局组件 Icon 在大屏运行时里的替身：接口不变（icon、color、size、svgClass、hoverColor），
 * 图标用 @vben/icons 的 IconifyIcon（大屏只用到 ep:* 图标数据，不用本地 svg-icon:）。
 * 外层的 i.v-icon 按源 ElIcon 的盒子显示（1em 见方、居中、字号即尺寸、颜色可继承），不依赖组件库。
 */
import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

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

/** 数字（含数字字符串）按 px */
const isNumeric = (size: number | string) =>
  typeof size === 'number' ||
  (size.trim() !== '' && !Number.isNaN(Number(size)));

// 子图标字号：数字沿用 px；其它单位已由外层设置，子图标用 1em 继承
const innerSize = computed(() =>
  isNumeric(props.size) ? `${props.size}px` : '1em',
);
const hoverClass = computed(() => (props.hoverColor ? 'v-icon--hover' : ''));
// 外层：字号即图标尺寸（同 ElIcon 的 size），颜色未传时继承
const boxStyle = computed(() => ({
  fontSize: isNumeric(props.size) ? `${props.size}px` : String(props.size),
  color: props.color,
  ...(props.hoverColor ? { '--icon-hover-color': props.hoverColor } : {}),
}));
</script>

<template>
  <i v-if="icon" class="v-icon" :class="[hoverClass]" :style="boxStyle">
    <IconifyIcon
      :icon="icon"
      class="iconify"
      :class="svgClass"
      :style="{ fontSize: innerSize, color }"
    />
  </i>
</template>

<style lang="scss">
// 同源 ElIcon 的盒子：1em 见方、内容居中、跟随文字颜色
.v-icon {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1em;
  height: 1em;
  font-style: normal;
  line-height: 1em;
  fill: currentcolor;
}

// IconifyIcon 的 color 为内联样式，需要 !important 覆盖
.v-icon--hover:hover {
  color: var(--icon-hover-color) !important;

  svg {
    color: var(--icon-hover-color) !important;
  }
}
</style>
