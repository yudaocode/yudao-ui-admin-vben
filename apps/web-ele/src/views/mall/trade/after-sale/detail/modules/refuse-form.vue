<script setup lang="ts">
import type { AfterSaleRefuseReqVO } from '#/api/mall/trade/after-sale';

import { useVbenModal } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { refuseAfterSale } from '#/api/mall/trade/after-sale';

import { useRefuseFormSchema } from '../../data';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useRefuseFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as AfterSaleRefuseReqVO;
      await refuseAfterSale(data);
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
    const data = modalApi.getData() as { id: number };
    if (!data?.id) {
      return;
    }
    await formApi.setValues({ id: data.id, refuseMemo: '' });
  },
});
</script>

<template>
  <Modal title="拒绝收货" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>
