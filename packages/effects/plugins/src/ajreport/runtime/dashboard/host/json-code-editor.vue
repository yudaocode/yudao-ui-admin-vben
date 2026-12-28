<script lang="ts" setup>
/**
 * 设计器 JSON 配置项的编辑器（静态数据等）：AJ 报表专用的 AjMonacoEditor（Monaco，JSON 模式），
 * 按源 JsonEditor 的用法对接：v-model 为对象，mode 为 view 时只读，height 为编辑区高度。
 * 按文本编辑，能解析成 JSON 时才回写对象，输入中途不是合法 JSON 时保留文本、不回写，显示实际的解析错误并转出 validate。
 * 宿主作为 host.jsonEditor 传入（用入口导出的异步组件 AjDashboardJsonEditor，打开编辑时才加载本组件和 Monaco）。
 */
import type { AjMonacoEditorValidation } from '../../../components';

import { ref, toRaw, watch } from 'vue';

import { AJ_MONACO_MODE, AjMonacoEditor } from '../../../components';

defineOptions({ name: 'AjDashboardJsonCodeEditor' });

const props = defineProps({
  height: { type: String, default: '400px' },
  mode: { type: String, default: 'view' },
  modelValue: { type: null, default: undefined },
});

const emit = defineEmits<{
  'update:modelValue': [value: unknown];
  validate: [result: AjMonacoEditorValidation];
}>();

const stringify = (value: unknown) => {
  try {
    return JSON.stringify(value ?? null, null, 2);
  } catch {
    return '';
  }
};

const text = ref(stringify(props.modelValue));
const error = ref(''); // 编辑文本的 JSON 解析错误
let lastEmitted: unknown;

// 外部改了值（不是本编辑器回写的）时重新显示；父级是响应式对象时读回的是回写值的代理，按原始值比较
watch(
  () => props.modelValue,
  (value) => {
    if (toRaw(value) !== lastEmitted) text.value = stringify(value);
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

/** 记录并转出校验结果 */
const handleValidate = (result: AjMonacoEditorValidation) => {
  error.value = result.valid ? '' : (result.message ?? '');
  emit('validate', result);
};
</script>

<template>
  <div>
    <div :style="{ height }" class="overflow-hidden">
      <AjMonacoEditor
        :value="text"
        :mode="AJ_MONACO_MODE.JSON"
        :readonly="mode === 'view'"
        bordered
        @update:value="handleChange"
        @validate="handleValidate"
      />
    </div>
    <div v-if="error" class="mt-1 text-xs text-destructive">
      JSON 格式错误：{{ error }}
    </div>
  </div>
</template>
