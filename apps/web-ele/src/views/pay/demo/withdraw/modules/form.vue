<script lang="ts" setup>
import type { PayDemoWithdrawCreateReqVO } from '#/api/pay/demo/withdraw';

import { useVbenModal } from '@vben/common-ui';
import { yuanToFen } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createDemoWithdraw } from '#/api/pay/demo/withdraw';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits(['success']);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    const data = (await formApi.getValues()) as PayDemoWithdrawCreateReqVO;
    try {
      await createDemoWithdraw({ ...data, price: yuanToFen(data.price) });
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-1/4" :title="$t('ui.actionTitle.create', ['示例提现单'])">
    <Form class="mx-4" />
  </Modal>
</template>
