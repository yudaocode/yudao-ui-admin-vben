<script setup lang="ts">
import { computed } from 'vue';

import { getDictObj, getStringDictOptions } from '@vben/hooks';
import { isValidColor, TinyColor } from '@vben/utils';

import { Tag } from 'ant-design-vue';

interface DictTagProps {
  type: string; // 字典类型
  value: any; // 字典值：string、number、boolean 或它们的数组
  separator?: string; // 字符串分隔符，仅 value 为字符串时生效
  gutter?: string; // 标签间距
  icon?: string; // 图标
}

const props = withDefaults(defineProps<DictTagProps>(), {
  separator: ',',
  gutter: '5px',
  icon: undefined,
});

/** 字典值统一为字符串数组，与字典值比较 */
const dictValues = computed<string[]>(() => {
  const value = props.value;
  if (Array.isArray(value)) {
    return value.map(String);
  }
  if (typeof value === 'string') {
    return value === '' ? [] : value.split(props.separator);
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return [String(value)];
  }
  return [];
});

/** 获取标签颜色 */
function getTagColor(colorType?: string, cssClass?: string): string {
  if (isValidColor(cssClass)) {
    return new TinyColor(cssClass).toHexString();
  }
  switch (colorType) {
    case 'danger': {
      return 'error';
    }
    case 'info': {
      return 'default';
    }
    case 'primary': {
      return 'processing';
    }
    default: {
      return colorType || 'default';
    }
  }
}

/** 获取字典标签，按字典选项顺序排列 */
const dictTags = computed(() => {
  if (!props.type || dictValues.value.length === 0) {
    return [];
  }
  const values = new Set(dictValues.value);
  return getStringDictOptions(props.type)
    .filter((option) => values.has(option.value))
    .map((option) => {
      const dict = getDictObj(props.type, option.value);
      return {
        color: getTagColor(dict?.colorType, dict?.cssClass),
        label: option.label || '',
        value: option.value,
      };
    });
});
</script>

<template>
  <div
    v-if="dictTags.length > 0"
    class="inline-flex items-center justify-center"
    :style="{ gap: gutter }"
  >
    <!-- 标签间距只由 gap 控制，最后一个标签保留组件默认外边距 -->
    <Tag
      v-for="(tag, index) in dictTags"
      :key="tag.value"
      :color="tag.color"
      :style="index < dictTags.length - 1 ? { marginInlineEnd: 0 } : undefined"
    >
      {{ tag.label }}
    </Tag>
  </div>
</template>
