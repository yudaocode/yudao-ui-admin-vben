<script setup lang="ts">
import { computed } from 'vue';

import { getDictObj, getStringDictOptions } from '@vben/hooks';
import { isValidColor, TinyColor } from '@vben/utils';

import { ElTag } from 'element-plus';

interface DictTagProps {
  type: string; // 字典类型
  value: any; // 字典值：string、number、boolean 或它们的数组
  separator?: string; // 字符串分隔符，仅 value 为字符串时生效
  gutter?: string; // 标签间距
  icon?: string; // 图标
}

type TagType = '' | 'danger' | 'info' | 'primary' | 'success' | 'warning';
type TagProps = {
  color?: string;
  style?: { color: string };
  type?: Exclude<TagType, ''>;
};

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

/** 获取标签类型 */
function getTagType(colorType?: string): TagType {
  switch (colorType) {
    case 'danger':
    case 'error': {
      return 'danger';
    }
    case 'default': {
      return '';
    }
    case 'info': {
      return 'info';
    }
    case 'primary':
    case 'processing': {
      return 'primary';
    }
    case 'success': {
      return 'success';
    }
    case 'warning': {
      return 'warning';
    }
    default: {
      return '';
    }
  }
}

/** 获取标签属性 */
function getTagProps(colorType?: string, cssClass?: string): TagProps {
  const type = getTagType(colorType);
  return {
    ...(type ? { type } : {}),
    ...(isValidColor(cssClass)
      ? {
          color: new TinyColor(cssClass).toHexString(),
          style: { color: '#fff' },
        }
      : {}),
  };
}

/** 获取字典标签，按字典选项顺序排列 */
const dictTags = computed(() => {
  if (!props.type || dictValues.value.length === 0) {
    return [];
  }
  const values = new Set(dictValues.value);
  return getStringDictOptions(props.type)
    .filter((option) => option.label && values.has(option.value))
    .map((option) => {
      const dict = getDictObj(props.type, option.value);
      return {
        label: option.label,
        tagProps: getTagProps(dict?.colorType, dict?.cssClass),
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
    <ElTag
      v-for="tag in dictTags"
      :key="tag.value"
      v-bind="tag.tagProps"
      disable-transitions
    >
      {{ tag.label }}
    </ElTag>
  </div>
</template>
