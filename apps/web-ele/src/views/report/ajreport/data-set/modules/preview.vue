<!-- 数据预览：展示已保存的结果样例 sampleResult -->
<script lang="ts" setup>
import type { AjDataSetRespVO } from '#/api/report/ajreport/data-set';

import { ref } from 'vue';

import { JsonViewer, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { getDataSet } from '#/api/report/ajreport/data-set';

const title = ref('数据预览');
const sampleResult = ref<any>({}); // 已保存的结果样例

const [Modal, modalApi] = useVbenModal({
  showCancelButton: false,
  confirmText: '关闭',
  onConfirm() {
    modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      sampleResult.value = {};
      return;
    }
    const row = modalApi.getData() as AjDataSetRespVO | undefined;
    if (!row?.id) {
      return;
    }
    title.value = row.name;
    modalApi.lock();
    try {
      const data = await getDataSet(row.id);
      if (data.sampleResult) {
        try {
          JSON.parse(data.sampleResult);
          // 传原文给 JsonViewer 解析，较长的数字（如雪花编号）不丢精度
          sampleResult.value = data.sampleResult;
        } catch {
          ElMessage.error('结果样例不是合法的 JSON');
        }
      }
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[70%]">
    <div class="max-h-[60vh] overflow-auto">
      <JsonViewer :value="sampleResult" :expand-depth="3" copyable boxed />
    </div>
  </Modal>
</template>
