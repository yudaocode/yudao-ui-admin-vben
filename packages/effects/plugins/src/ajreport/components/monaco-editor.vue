<!-- AJ 报表专用的代码编辑器（Monaco）：只引入编辑器核心、sql / javascript / java 基础高亮和一个 editor worker，经 ./index.ts 异步加载 -->
<script lang="ts" setup>
import type { AjMonacoEditorProps, AjMonacoEditorValidation } from './types';

import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

import { usePreferences } from '@vben/preferences';

import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
// oxlint-disable-next-line import/default -- default 由 Vite ?worker 变换生成（类型见 vite/client 的 '*?worker'），oxlint 按去掉查询后的 editor.worker.js 检查导出，属误报
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';

import { AJ_MONACO_MODE } from './types';

// 编辑器核心功能贡献（补全、查找、剪贴板、括号匹配等）；不含任何语言服务
import 'monaco-editor/esm/vs/editor/editor.all.js';
import 'monaco-editor/esm/vs/basic-languages/sql/sql.contribution';
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution';
import 'monaco-editor/esm/vs/basic-languages/java/java.contribution';

defineOptions({ name: 'AjMonacoEditor' });

const props = withDefaults(defineProps<AjMonacoEditorProps>(), {
  mode: AJ_MONACO_MODE.JSON,
  value: '',
  readonly: false,
  bordered: false,
});
const emit = defineEmits<{
  change: [value: string];
  ready: [
    editor: monaco.editor.IStandaloneCodeEditor,
    monacoApi: typeof monaco,
  ];
  'update:value': [value: string];
  validate: [result: AjMonacoEditorValidation];
}>();

// 只配基础的 editor worker；宿主其他地方已经配置过 MonacoEnvironment 时不覆盖
// Monaco 读取 globalThis.MonacoEnvironment，主线程里与 window 是同一对象；它的全局声明是 let，只能经 Window 类型访问
if (!window.MonacoEnvironment) {
  window.MonacoEnvironment = { getWorker: () => new EditorWorker() };
}

const MARKER_OWNER = 'aj-monaco-editor-json'; // JSON 错误标记的归属，只清除本组件设置的标记

const { isDark } = usePreferences();
const containerRef = ref<HTMLElement>();

let editor: monaco.editor.IStandaloneCodeEditor | undefined;
let applyingExternalValue = false; // 外部赋值时不回写 update:value
let lastValidation: AjMonacoEditorValidation | undefined; // 上次通知的校验结果，结果不变时不重复通知

/** 编辑器模式到 Monaco 语言 id：JSON 没有引入语言服务，借用 javascript 的语法高亮 */
function getMonacoLanguage() {
  return props.mode === AJ_MONACO_MODE.JSON
    ? AJ_MONACO_MODE.JAVASCRIPT
    : props.mode;
}

/** 按明暗主题取 Monaco 主题 */
function getTheme() {
  return isDark.value ? 'vs-dark' : 'vs';
}

/** 从 JSON.parse 的错误信息里取出错位置（Chrome 带 position，Firefox 带 line / column），取不到时标在末尾 */
function getErrorPosition(
  model: monaco.editor.ITextModel,
  text: string,
  errorMessage: string,
) {
  const lineColumn = /line (\d+) column (\d+)/.exec(errorMessage);
  if (lineColumn) {
    return {
      lineNumber: Number(lineColumn[1]),
      column: Number(lineColumn[2]),
    };
  }
  const position = /position (\d+)/.exec(errorMessage);
  return model.getPositionAt(position ? Number(position[1]) : text.length);
}

/** json 模式：校验当前文本，在编辑器中标出错误位置，校验结果有变化时通知调用方；其他模式清除标记 */
function validateJson() {
  const model = editor?.getModel();
  if (!model) {
    return;
  }
  if (props.mode !== AJ_MONACO_MODE.JSON) {
    monaco.editor.setModelMarkers(model, MARKER_OWNER, []);
    lastValidation = undefined;
    return;
  }
  const text = model.getValue();
  let result: AjMonacoEditorValidation = { valid: true };
  const markers: monaco.editor.IMarkerData[] = [];
  if (text.trim()) {
    try {
      JSON.parse(text);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      result = { valid: false, message };
      const { lineNumber, column } = getErrorPosition(model, text, message);
      markers.push({
        severity: monaco.MarkerSeverity.Error,
        message,
        startLineNumber: lineNumber,
        startColumn: column,
        endLineNumber: lineNumber,
        endColumn: column + 1,
      });
    }
  } else {
    result = { valid: false, message: 'JSON 内容不能为空' };
  }
  monaco.editor.setModelMarkers(model, MARKER_OWNER, markers);
  if (
    lastValidation?.valid !== result.valid ||
    lastValidation?.message !== result.message
  ) {
    lastValidation = result;
    emit('validate', result);
  }
}

/** 初始化 */
onMounted(() => {
  if (!containerRef.value) {
    return;
  }
  editor = monaco.editor.create(containerRef.value, {
    value: props.value,
    language: getMonacoLanguage(),
    theme: getTheme(),
    readOnly: props.readonly,
    automaticLayout: true,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    tabSize: 2,
    fontSize: 13,
    lineNumbers: 'on',
  });
  editor.onDidChangeModelContent(() => {
    validateJson();
    if (applyingExternalValue) {
      return;
    }
    const value = editor!.getValue();
    emit('update:value', value);
    emit('change', value);
  });
  validateJson();
  emit('ready', editor, monaco);
});

watch(
  () => props.value,
  (value) => {
    if (!editor || editor.getValue() === value) {
      return;
    }
    applyingExternalValue = true;
    try {
      editor.setValue(value);
    } finally {
      applyingExternalValue = false;
    }
  },
);

watch(
  () => props.readonly,
  (readOnly) => editor?.updateOptions({ readOnly }),
);

watch(
  () => props.mode,
  () => {
    const model = editor?.getModel();
    if (model) {
      monaco.editor.setModelLanguage(model, getMonacoLanguage());
    }
    validateJson();
  },
);

// 跟随宿主亮/暗主题（Monaco 的主题是全局的）
watch(isDark, () => monaco.editor.setTheme(getTheme()));

/** 卸载 */
onBeforeUnmount(() => {
  const model = editor?.getModel();
  editor?.dispose();
  model?.dispose();
  editor = undefined;
});
</script>

<template>
  <!-- Esc 用来关闭编辑器内的补全提示，不能冒泡到外层弹窗，否则会关掉弹窗并丢失未保存的内容 -->
  <div
    class="relative h-full w-full"
    :class="{ 'rounded-md border border-border': bordered }"
    @keydown.esc.stop
  >
    <div ref="containerRef" class="h-full w-full"></div>
  </div>
</template>

<style>
/*
 * Monaco 自带的样式里有一个全局的 @keyframes progress（进度条动画，编辑器里用不到），
 * 会覆盖 Element Plus el-progress 条纹动画同名的 keyframes。这里在 Monaco 样式之后恢复 Element Plus 的定义；
 * Ant Design Vue 的进度条不用这个名字，不受影响。keyframes 不能写在 scoped 里（会被改名）。
 */
@keyframes progress {
  0% {
    background-position: 0 0;
  }

  100% {
    background-position: 32px 0;
  }
}
</style>
