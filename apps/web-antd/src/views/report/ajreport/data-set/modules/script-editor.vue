<!-- SQL、脚本、JSON 编辑器：复用 @vben/plugins 的 CodeEditor（CodeMirror），固定高度并加边框 -->
<script lang="ts" setup>
import { CodeEditor } from '@vben/plugins/code-editor';

withDefaults(
  defineProps<{
    height?: string;
    mode?: string;
    readonly?: boolean;
  }>(),
  {
    height: '240px',
    mode: 'text/x-sql',
    readonly: false,
  },
);

const modelValue = defineModel<string>({ default: '' });
</script>

<template>
  <!-- Esc 不冒泡到外层弹窗，避免误关弹窗、丢失未保存的内容 -->
  <div
    class="w-full overflow-hidden rounded border border-solid border-border"
    :style="{ height }"
    @keydown.esc.stop
  >
    <CodeEditor
      :value="modelValue"
      :mode="mode"
      :readonly="readonly"
      :auto-format="false"
      @change="(value: string) => (modelValue = value)"
    />
  </div>
</template>
