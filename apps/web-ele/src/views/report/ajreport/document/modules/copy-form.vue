<script lang="ts" setup>
import type { ReportAjReportApi } from '#/api/report/ajreport/report';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { copyDocument } from '#/api/report/ajreport/document';

import { useCopyFormSchema } from '../data';

/** 复制数据报表：复制基本信息、可见范围和设计内容，不复制分享 */
defineOptions({ name: 'ReportAjDocumentCopyForm' });

const emit = defineEmits(['success']);
const sourceId = ref<number>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useCopyFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid || !sourceId.value) {
      return;
    }
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      await copyDocument({
        id: sourceId.value,
        name: values.name,
        code: values.code,
      });
      ElMessage.success('复制成功');
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      sourceId.value = undefined;
      return;
    }
    const row = modalApi.getData() as ReportAjReportApi.Report;
    sourceId.value = row.id;
    // 新编码默认为「原编码_copy」，可以改
    await formApi.setValues({ name: row.name, code: `${row.code}_copy` });
    await formApi.resetValidate();
  },
});
</script>

<template>
  <Modal class="w-[480px]" title="数据报表--复制">
    <Form class="mx-4" />
  </Modal>
</template>
