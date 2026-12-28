<script lang="ts" setup>
import type { Ref } from 'vue';

import type { IotProductRespVO } from '#/api/iot/product/product';

import { inject, ref } from 'vue';

import { JsonViewer, useVbenModal } from '@vben/common-ui';
import { IOT_PROVIDE_KEY } from '@vben/constants';
import { CodeEditor, MODE } from '@vben/plugins/code-editor';

import { ElAlert, ElRadioButton, ElRadioGroup } from 'element-plus';

import { getThingModelTSLByProductId } from '#/api/iot/thing-model';

const product = inject<Ref<IotProductRespVO>>(IOT_PROVIDE_KEY.PRODUCT);

const viewMode = ref<'editor' | 'view'>('view');
const thingModelTSL = ref<any>({});
const tslString = ref('{}'); // 编辑器视图的 JSON 文本
const tslError = ref(''); // 编辑器视图的 JSON 校验错误

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    modalApi.lock();
    try {
      // 加载物模型 TSL
      thingModelTSL.value = await getThingModelTSLByProductId(
        product?.value?.id || 0,
      );
      tslString.value = JSON.stringify(thingModelTSL.value, null, 2);
      tslError.value = '';
    } finally {
      modalApi.unlock();
    }
  },
});

/** 编辑器内容变化：JSON 合法时同步到代码视图；输入中途不合法时保留文本，代码视图仍展示最近一次合法的内容 */
function handleTslChange(text: string) {
  try {
    thingModelTSL.value = JSON.parse(text);
  } catch {
    // 错误由编辑器的校验结果展示
  }
}
</script>

<template>
  <Modal :footer="false" class="w-3/5" title="物模型 TSL">
    <div class="mx-4">
      <div class="mb-4">
        <ElRadioGroup v-model="viewMode" size="small">
          <ElRadioButton value="view">代码视图</ElRadioButton>
          <ElRadioButton value="editor">编辑器视图</ElRadioButton>
        </ElRadioGroup>
      </div>
      <!-- 代码视图：只读的 JSON 树 -->
      <template v-if="viewMode === 'view'">
        <ElAlert
          v-if="tslError"
          :closable="false"
          class="!mb-2"
          title="编辑器视图的内容不是合法的 JSON，这里展示最近一次合法的内容"
          show-icon
          type="warning"
        />
        <div
          class="max-h-[600px] overflow-y-auto rounded border border-border p-3"
        >
          <JsonViewer :value="thingModelTSL" copyable expanded />
        </div>
      </template>
      <!-- 编辑器视图：可编辑 -->
      <template v-else>
        <div class="h-[500px]">
          <CodeEditor
            v-model:value="tslString"
            :mode="MODE.JSON"
            bordered
            @change="handleTslChange"
            @validate="tslError = $event.valid ? '' : ($event.message ?? '')"
          />
        </div>
        <div v-if="tslError" class="mt-1 text-xs text-destructive">
          JSON 格式错误：{{ tslError }}
        </div>
      </template>
    </div>
  </Modal>
</template>
