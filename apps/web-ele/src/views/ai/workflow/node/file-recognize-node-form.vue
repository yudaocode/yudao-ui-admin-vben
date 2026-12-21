<!-- AI 工作流：文字识别、语音识别节点配置。复用图片识别、语音识别的同一条识别链路，只有模型类型、文件类型不同 -->
<script lang="ts" setup>
import { computed, ref } from 'vue';

import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@vben/constants';

import { ElForm, ElFormItem, ElInput, ElInputNumber } from 'element-plus';

import { ModelSelect } from '#/views/ai/model/components';
import { WORKFLOW_MEDIA_TIMEOUTS } from '#/views/ai/workflow/utils';

import NodeReferenceTags from './node-reference-tags.vue';

defineOptions({ name: 'AiWorkflowFileRecognizeNodeForm' });

const props = defineProps<{
  references: string[]; // 可引用变量
  type: string; // 节点类型：ocr 文字识别、asr 语音识别
}>();

const emit = defineEmits<{
  resourceName: [id: number, name: string]; // 选择了模型：用于画布的节点摘要
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const modelSelectRef = ref<InstanceType<typeof ModelSelect>>();

const meta = computed(() =>
  props.type === AiWorkflowNodeTypeEnum.ASR
    ? {
        modelType: AiModelTypeEnum.ASR,
        modelLabel: '语音识别模型',
        fileLabel: '音频地址',
        placeholder: '音频地址，或 {{speech_1.url}}',
        creationName: '语音识别',
        recordName: '我的语音识别',
        idField: 'asrId',
      }
    : {
        modelType: AiModelTypeEnum.OCR,
        modelLabel: '文字识别模型',
        fileLabel: '图片地址',
        placeholder: '图片地址，或 {{image_1.url}}',
        creationName: '图片识别',
        recordName: '我的图片识别',
        idField: 'ocrId',
      },
); // 两种节点的差异：模型类型、文件说明、输出的记录编号字段
const timeout = computed(() => WORKFLOW_MEDIA_TIMEOUTS[props.type]!);
const idReference = computed(() => `{{ 节点编号.${meta.value.idField} }}`); // 记录编号的引用写法，例如 {{节点编号.ocrId}}

/** 选择模型：回传名称 */
function handleModelChange() {
  const name = modelSelectRef.value?.format(config.value.modelId);
  if (name) {
    emit('resourceName', config.value.modelId, name);
  }
}

/** 点击变量：追加到文件地址 */
function handleInsert(reference: string) {
  config.value.fileUrl = (config.value.fileUrl || '') + reference;
}
</script>

<template>
  <ElForm label-position="top">
    <ElFormItem :label="meta.modelLabel" required>
      <ModelSelect
        ref="modelSelectRef"
        v-model="config.modelId"
        :type="meta.modelType"
        :placeholder="`请选择${meta.modelLabel}`"
        @change="handleModelChange"
      />
    </ElFormItem>
    <ElFormItem :label="meta.fileLabel" required>
      <ElInput
        v-model="config.fileUrl"
        :placeholder="meta.placeholder"
        :maxlength="1024"
        clearable
      />
    </ElFormItem>
    <ElFormItem label="超时（秒）">
      <ElInputNumber
        controls-position="right"
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :placeholder="`默认 ${timeout.default}`"
      />
    </ElFormItem>
    <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
      复用 {{ meta.creationName }}：识别记录在「{{
        meta.recordName
      }}」，与创作页同一条下载、识别链路； 文件地址运行时只接受
      http(s)。每次执行都会计费，失败不重试；超时、停止只中断等待
    </div>
    <div class="text-muted-foreground text-xs">
      输出：
      <code v-pre>{{ 节点编号.text }}</code>
      （识别文本）、
      <code>{{ idReference }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
