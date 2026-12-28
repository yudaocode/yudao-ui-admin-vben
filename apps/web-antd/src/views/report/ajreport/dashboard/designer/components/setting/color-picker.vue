<!--
 * @Descripttion: 报表设计--报表管理
 * @Author: Devli
 * @Date: 2021-4-9 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2022-05-17 17:38:44
-->
<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import { Input, Popover, Slider } from 'ant-design-vue';

import { ColorPicker as NativeColorPicker } from '#/components/color-picker';

defineOptions({ name: 'ColorPicker' });

const props = withDefaults(
  defineProps<{
    value?: string;
  }>(),
  {
    value: '',
  },
);
const emit = defineEmits<{
  'update:value': [colorValue: string];
  change: [colorValue: string];
}>();

const predefineColors = [
  '#ff4500',
  '#ff8c00',
  '#ffd700',
  '#90ee90',
  '#00ced1',
  '#1e90ff',
  '#c71585',
]; // 预设色（同源 ElColorPicker 的 predefine）

const colorValue = ref(props.value || '');

watch(
  () => props.value,
  (val) => {
    colorValue.value = val || '';
  },
);

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

let parseContext: CanvasRenderingContext2D | null | undefined;

/**
 * 解析颜色字符串（hex、rgb、rgba、transparent、颜色名等）：借浏览器的 canvas 规范化，
 * 不认识的值返回 null。规范化结果是 #rrggbb 或 rgba(r, g, b, a)
 */
function parseColor(value: string): null | Rgba {
  const text = value?.trim();
  if (!text) {
    return null;
  }
  if (parseContext === undefined) {
    parseContext = document.createElement('canvas').getContext('2d');
  }
  if (!parseContext) {
    return null;
  }
  // 先放一个哨兵，赋值不合法时 fillStyle 保持哨兵不变
  parseContext.fillStyle = '#010203';
  parseContext.fillStyle = text;
  const normalized = String(parseContext.fillStyle);
  if (normalized === '#010203' && !/^#010203$/i.test(text)) {
    return null;
  }
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(normalized);
  if (hex) {
    return {
      r: Number.parseInt(hex[1]!, 16),
      g: Number.parseInt(hex[2]!, 16),
      b: Number.parseInt(hex[3]!, 16),
      a: 1,
    };
  }
  const rgba = /^rgba?\(([^)]+)\)$/i.exec(normalized);
  if (!rgba) {
    return null;
  }
  const [r = 0, g = 0, b = 0, a = 1] = rgba[1]!
    .split(',')
    .map((part) => Number(part.trim()));
  return {
    r,
    g,
    b,
    a,
  };
}

function toHex(n: number) {
  return Math.round(n).toString(16).padStart(2, '0');
}

const current = computed<Rgba>(
  () => parseColor(colorValue.value) ?? { r: 0, g: 0, b: 0, a: 1 },
); // 当前颜色：解析不了时按黑色、不透明显示
const swatchHex = computed(
  () =>
    `#${toHex(current.value.r)}${toHex(current.value.g)}${toHex(current.value.b)}`,
); // 原生取色器只认六位 hex，取当前颜色的 RGB 部分
/** 输出格式同源 ElColorPicker show-alpha：rgba(r, g, b, a) */
function formatRgba({ r, g, b, a }: Rgba) {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Number(a.toFixed(2))})`;
}

const swatchStyle = computed(() => ({
  backgroundColor: colorValue.value ? formatRgba(current.value) : 'transparent',
})); // 色块按实际颜色（含透明度）显示

const alphaPercent = ref(100); // 透明度百分比：拖动时只改滑块，松手后回传；颜色变化时同步
watch(
  () => current.value.a,
  (a) => {
    alphaPercent.value = Math.round(a * 100);
  },
  { immediate: true },
);

/** 输入框回车或失焦、取色面板选定后回传 */
function changeColor(val?: null | string) {
  colorValue.value = val || '';
  emit('update:value', colorValue.value);
  emit('change', colorValue.value);
}

/** 改 RGB 时保留原透明度 */
function handlePickRgb(hex: string) {
  const picked = parseColor(hex);
  if (!picked) {
    return;
  }
  changeColor(formatRgba({ ...picked, a: current.value.a }));
}

/** 调整透明度，RGB 不变 */
function handleAlphaChange(value: [number, number] | number) {
  const percent = Array.isArray(value) ? value[0] : value;
  changeColor(formatRgba({ ...current.value, a: percent / 100 }));
}

/** 预设色（不透明） */
function handlePreset(hex: string) {
  const picked = parseColor(hex);
  if (picked) {
    changeColor(formatRgba(picked));
  }
}

/** 输入过程中不回传；点清除图标（事件类型为 click）时立即回传空值 */
function handleInputChange(event: Event) {
  if (event.type === 'click' && !colorValue.value) {
    changeColor('');
  }
}
</script>

<template>
  <Input
    v-model:value="colorValue"
    allow-clear
    placeholder="请输入颜色"
    size="small"
    @blur="changeColor(colorValue)"
    @change="handleInputChange"
    @press-enter="changeColor(colorValue)"
  >
    <template #addonAfter>
      <Popover placement="bottomRight" trigger="click">
        <template #content>
          <div class="aj-color-panel">
            <NativeColorPicker
              class="aj-color-panel__rgb"
              :model-value="swatchHex"
              @change="handlePickRgb"
            />
            <div class="aj-color-panel__alpha">
              <span>透明度</span>
              <Slider
                class="flex-1"
                :max="100"
                :min="0"
                v-model:value="alphaPercent"
                @after-change="handleAlphaChange"
              />
            </div>
            <div class="aj-color-panel__presets">
              <button
                v-for="color in predefineColors"
                :key="color"
                :aria-label="`预设颜色 ${color}`"
                class="aj-color-panel__preset"
                :style="{ backgroundColor: color }"
                type="button"
                @click="handlePreset(color)"
              ></button>
            </div>
          </div>
        </template>
        <button
          aria-label="选择颜色"
          class="aj-color-swatch"
          title="选择颜色"
          type="button"
        >
          <span class="aj-color-swatch__color" :style="swatchStyle"></span>
        </button>
      </Popover>
    </template>
  </Input>
</template>

<style lang="scss" scoped>
/* 后缀槽里的色块：棋盘格底衬出透明度 */
.aj-color-swatch {
  display: block;
  width: 23px;
  height: 18px;
  padding: 0;
  cursor: pointer;
  background: repeating-conic-gradient(#ccc 0% 25%, #fff 0% 50%) 0 0 / 8px 8px;
  border: 1px solid #3f5673;
  border-radius: 2px;
}

.aj-color-swatch__color {
  display: block;
  width: 100%;
  height: 100%;
}
</style>

<!-- 取色面板在 Popover 里（挂在 body 下），scoped 匹配不到，用专属类名 -->
<style lang="scss">
.aj-color-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 200px;

  &__rgb {
    width: 100% !important;
    height: 32px !important;
  }

  &__alpha {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 12px;
  }

  &__presets {
    display: flex;
    gap: 6px;
  }

  &__preset {
    width: 20px;
    height: 20px;
    padding: 0;
    cursor: pointer;
    border: 1px solid #3f5673;
    border-radius: 2px;
  }
}
</style>
