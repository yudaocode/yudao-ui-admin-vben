<!-- 复制数据集：新编码默认为「原编码_copy」，可以改；不截断，超过 50 个字符时按表单规则提示 -->
<script lang="ts" setup>
import type {
  AjDataSetCopyReqVO,
  AjDataSetRespVO,
} from '#/api/report/ajreport/data-set';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { copyDataSet } from '#/api/report/ajreport/data-set';
import { $t } from '#/locales';

import { useCopyFormSchema } from '../data';

defineOptions({ name: 'ReportAjDataSetCopyForm' });

const emit = defineEmits<{ success: [] }>();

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
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as AjDataSetCopyReqVO;
      await copyDataSet(data);
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const row = modalApi.getData() as AjDataSetRespVO | undefined;
    if (!row?.id) {
      return;
    }
    await formApi.setValues({
      id: row.id,
      name: row.name,
      code: `${row.code}_copy`,
    });
  },
});
</script>

<template>
  <Modal title="复制数据集" class="w-[480px]">
    <Form class="mx-4" />
  </Modal>
</template>
