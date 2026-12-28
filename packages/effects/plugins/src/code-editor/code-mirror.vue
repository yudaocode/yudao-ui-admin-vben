<script lang="ts" setup>
import type { Nullable } from '@vben/types';

import type { CodeEditorProps } from './types';

import {
  nextTick,
  onMounted,
  onUnmounted,
  ref,
  unref,
  watch,
  watchEffect,
} from 'vue';

import { usePreferences } from '@vben/preferences';

import { useDebounceFn, useWindowSize } from '@vueuse/core';
import CodeMirror from 'codemirror';

import { MODE } from './types';

// modes
import 'codemirror/mode/javascript/javascript';
import 'codemirror/mode/css/css';
import 'codemirror/mode/htmlmixed/htmlmixed';
import 'codemirror/mode/xml/xml';
import 'codemirror/mode/clike/clike';
import 'codemirror/mode/sql/sql';

// css
import './codemirror.css';
import 'codemirror/theme/idea.css';
import 'codemirror/theme/material-palenight.css';

const props = withDefaults(
  defineProps<
    {
      errorIndex?: number; // JSON 解析出错的字符位置，标出该处
    } & CodeEditorProps
  >(),
  {
    mode: MODE.JSON,
    value: '',
    readonly: false,
    errorIndex: undefined,
  },
); // 边框和 autoFormat 由外层 code-editor.vue 处理

const emit = defineEmits(['change']);

const { isDark } = usePreferences();
const { width, height } = useWindowSize();

const el = ref();
let editor: Nullable<CodeMirror.Editor>;
let errorMark: CodeMirror.TextMarker | undefined;

const debounceRefresh = useDebounceFn(refresh, 100);

/** 标出 JSON 解析出错的位置：位置在末尾时标最后一个字符 */
function markError() {
  errorMark?.clear();
  errorMark = undefined;
  const index = props.errorIndex;
  const length = editor?.getValue().length ?? 0;
  if (!editor || index === undefined || length === 0) return;
  const start = Math.min(index, length - 1);
  errorMark = editor.markText(
    editor.posFromIndex(start),
    editor.posFromIndex(start + 1),
    { className: 'code-editor-json-error' },
  );
}

watch(
  () => props.value,
  async (value) => {
    await nextTick();
    const oldValue = editor?.getValue();
    if (value !== oldValue) {
      editor?.setValue(value || '');
      markError();
    }
  },
  { flush: 'post' },
);

watchEffect(() => {
  editor?.setOption('mode', props.mode);
});

watch(
  () => props.readonly,
  (readOnly) => editor?.setOption('readOnly', readOnly),
);

watch(() => props.errorIndex, markError, { flush: 'post' });

watch(
  () => isDark.value,
  async () => {
    setTheme();
  },
  {
    immediate: true,
  },
);

watch(
  () => [width.value, height.value],
  async () => {
    debounceRefresh();
  },
);

function setTheme() {
  unref(editor)?.setOption(
    'theme',
    isDark.value ? 'material-palenight' : 'idea',
  );
}

function refresh() {
  editor?.refresh();
}

async function init() {
  const addonOptions = {
    autoCloseBrackets: true,
    autoCloseTags: true,
    foldGutter: true,
    gutters: ['CodeMirror-linenumbers'],
  };

  editor = CodeMirror(el.value!, {
    value: '',
    mode: props.mode,
    readOnly: props.readonly,
    tabSize: 2,
    theme: 'material-palenight',
    lineWrapping: true,
    lineNumbers: true,
    ...addonOptions,
  });
  editor?.setValue(props.value);
  setTheme();
  editor?.on('change', (instance, change) => {
    // 外部赋值（setValue）不回写
    if (change.origin === 'setValue') return;
    emit('change', instance.getValue());
  });
  markError();
}

onMounted(async () => {
  await nextTick();
  init();
});

onUnmounted(() => {
  errorMark?.clear();
  editor = null;
});
</script>

<template>
  <div ref="el" class="relative !h-full w-full overflow-hidden"></div>
</template>

<style scoped>
:deep(.code-editor-json-error) {
  text-decoration: wavy underline hsl(var(--destructive));
  background-color: hsl(var(--destructive) / 15%);
}
</style>
