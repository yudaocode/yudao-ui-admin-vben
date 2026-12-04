<script lang="ts" setup>
/**
 * 设计器 JSON 配置项的编辑器（静态数据等）：Vben 的 CodeEditor（CodeMirror，JSON 模式），
 * 按源 JsonEditor 的用法对接：v-model 为对象，mode 为 view 时只读，height 为编辑区高度。
 * 按文本编辑，能解析成 JSON 时才回写对象，输入中途不是合法 JSON 时保留文本、不回写。
 * 宿主作为 host.jsonEditor 传入（用入口导出的异步组件 AjDashboardJsonEditor，打开编辑时才加载 CodeMirror）。
 */
import { ref, watch } from 'vue';

import { CodeEditor, MODE } from '../../../../code-editor';

defineOptions({ name: 'AjDashboardJsonCodeEditor' });

const props = defineProps({
  height: { type: String, default: '400px' },
  mode: { type: String, default: 'view' },
  modelValue: { type: null, default: undefined },
});

const emit = defineEmits<{ 'update:modelValue': [value: unknown] }>();

const stringify = (value: unknown) => {
  try {
    return JSON.stringify(value ?? null, null, 2);
  } catch {
    return '';
  }
};

const text = ref(stringify(props.modelValue));
let lastEmitted: unknown;

// 外部改了值（不是本编辑器回写的）时重新显示
watch(
  () => props.modelValue,
  (value) => {
    if (value !== lastEmitted) text.value = stringify(value);
  },
  { deep: true },
);

const handleChange = (value: string) => {
  text.value = value;
  try {
    lastEmitted = JSON.parse(value);
  } catch {
    return; // 输入中途不是合法 JSON：不回写
  }
  emit('update:modelValue', lastEmitted);
};
</script>

<template>
  <div :style="{ height }" class="overflow-hidden">
    <!-- 不自动格式化：传回的就是编辑中的文本，编辑器不重设内容，光标不跳 -->
    <CodeEditor
      :value="text"
      :mode="MODE.JSON"
      :readonly="mode === 'view'"
      :auto-format="false"
      bordered
      @update:value="handleChange"
    />
  </div>
</template>
