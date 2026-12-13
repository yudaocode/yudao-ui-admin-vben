<!-- SQL、脚本、JSON 编辑器：复用 AJ 报表专用的 AjMonacoEditor（Monaco），固定高度并加边框；SQL 模式另接关键字、参数补全 -->
<script lang="ts" setup>
import type {
  AjMonacoEditorValidation,
  MonacoLike,
} from '@vben/plugins/ajreport/components';

import type { SqlParamHint } from '../constants';

import { onBeforeUnmount, watch } from 'vue';

import {
  AjMonacoEditor,
  bindSqlParamHints,
  registerSqlCompletion,
} from '@vben/plugins/ajreport/components';

import { AJ_EDITOR_MODE } from '../constants';

const props = withDefaults(
  defineProps<{
    height?: string;
    mode?: string;
    paramHints?: SqlParamHint[]; // SQL 参数补全：当前表单的参数和登录用户变量，补全时现取
    readonly?: boolean;
  }>(),
  {
    height: '240px',
    mode: AJ_EDITOR_MODE.SQL,
    paramHints: () => [],
    readonly: false,
  },
);
const emit = defineEmits<{ validate: [result: AjMonacoEditorValidation] }>();

const modelValue = defineModel<string>({ default: '' });

let monacoApi: MonacoLike | undefined;
let modelUri: string | undefined;
let sqlCompletion: undefined | { dispose(): void };
let unbindParamHints: (() => void) | undefined;

/** SQL 模式时接上关键字、参数补全，其他模式释放；参数按本编辑器的 model 登记，补全时读取最新的 paramHints */
function syncSqlCompletion() {
  if (!monacoApi) {
    return;
  }
  if (props.mode === AJ_EDITOR_MODE.SQL) {
    if (!sqlCompletion) {
      sqlCompletion = registerSqlCompletion(monacoApi);
    }
    if (modelUri && !unbindParamHints) {
      unbindParamHints = bindSqlParamHints(modelUri, () => props.paramHints);
    }
  } else {
    unbindParamHints?.();
    unbindParamHints = undefined;
    sqlCompletion?.dispose();
    sqlCompletion = undefined;
  }
}

/** 编辑器挂载后拿到 Monaco 命名空间和 model，接上 SQL 补全 */
function handleReady(
  editor: { getModel(): null | { uri: { toString(): string } } },
  monaco: unknown,
) {
  monacoApi = monaco as MonacoLike;
  modelUri = editor.getModel()?.uri.toString();
  syncSqlCompletion();
}

watch(() => props.mode, syncSqlCompletion);

/** 卸载 */
onBeforeUnmount(() => {
  unbindParamHints?.();
  unbindParamHints = undefined;
  sqlCompletion?.dispose();
  sqlCompletion = undefined;
});
</script>

<template>
  <div class="w-full" :style="{ height }">
    <AjMonacoEditor
      v-model:value="modelValue"
      :mode="mode"
      :readonly="readonly"
      bordered
      @validate="emit('validate', $event)"
      @ready="handleReady"
    />
  </div>
</template>
