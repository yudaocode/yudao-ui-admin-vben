<!-- 查询编辑器下方的参数提示：列出查询参数和登录用户变量，点击复制 ${参数名} -->
<script lang="ts" setup>
import type { SqlParamHint } from '../constants';

import { computed } from 'vue';

import { useClipboard } from '@vueuse/core';
import { message, Tag, Tooltip } from 'ant-design-vue';

import { AJ_PARAM_KIND_DETAIL, AJ_PARAM_KIND_USAGE } from '../constants';

const props = defineProps<{
  hints: SqlParamHint[];
}>();

/** 参数名的字符：字母（含中文）、组合标记、数字、_ . - */
const PARAM_NAME = /^[\p{L}\p{M}\p{N}_.-]+$/u;

/** 去重：同名时登录用户变量优先（取数时服务端的值覆盖同名参数），其余保留第一个 */
const list = computed(() => {
  const map = new Map<string, SqlParamHint>();
  for (const hint of props.hints) {
    const name = hint.name?.trim();
    if (!name || !PARAM_NAME.test(name)) {
      continue;
    }
    const exists = map.get(name);
    if (!exists || (hint.kind === 'login' && exists.kind !== 'login')) {
      map.set(name, { ...hint, name });
    }
  }
  return [...map.values()];
});

const KIND_COLOR: Record<SqlParamHint['kind'], string> = {
  value: 'blue',
  fragment: 'orange',
  login: 'green',
};

const { copy } = useClipboard({ legacy: true });

/** 参数占位符：${参数名} */
function toPlaceholder(name: string) {
  return `\${${name}}`;
}

/** 复制参数占位符 */
async function handleCopy(hint: SqlParamHint) {
  const text = toPlaceholder(hint.name);
  await copy(text);
  message.success(`已复制 ${text}`);
}
</script>

<template>
  <div v-if="list.length > 0" class="flex flex-wrap items-center gap-y-1">
    <span class="mr-1 text-xs text-muted-foreground">参数（点击复制）：</span>
    <Tooltip v-for="hint in list" :key="hint.name">
      <template #title>
        <div>{{ AJ_PARAM_KIND_DETAIL[hint.kind] }}</div>
        <div v-if="hint.description">{{ hint.description }}</div>
        <div>{{ hint.usage || AJ_PARAM_KIND_USAGE[hint.kind] }}</div>
      </template>
      <Tag
        :color="KIND_COLOR[hint.kind]"
        class="cursor-pointer"
        @click="handleCopy(hint)"
      >
        {{ toPlaceholder(hint.name) }}
      </Tag>
    </Tooltip>
  </div>
</template>
