<script lang="ts" setup>
import type { ReportAjReportApi } from '#/api/report/ajreport/report';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { copyPrint } from '#/api/report/ajreport/print';

import { useCopyFormSchema } from '../data';

/** 复制打印模板：版式内容同源，使用新编码、新名称 */
defineOptions({ name: 'ReportAjPrintCopyForm' });

const emit = defineEmits(['success']);
const sourceId = ref<number>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 90,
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
      await copyPrint({
        id: sourceId.value,
        code: values.code,
        name: values.name,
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
    // row 是打印分页的列表行（共用报表列表的字段），只用编号、编码、名称
    const row = modalApi.getData() as ReportAjReportApi.Report;
    sourceId.value = row.id;
    await formApi.setValues({
      sourceName: `${row.name}（${row.code}）`,
      code: `${row.code}_copy`,
      name: `${row.name}（副本）`,
    });
    await formApi.resetValidate();
  },
});
</script>

<template>
  <Modal class="w-[520px]" title="复制打印模板">
    <Form class="mx-4" />
  </Modal>
</template>
