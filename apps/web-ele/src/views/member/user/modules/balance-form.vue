<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { formatFenToYuan, yuanToFen } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getUser } from '#/api/member/user';
import { getWallet, updateWalletBalance } from '#/api/pay/wallet/balance';
import { $t } from '#/locales';

import { useBalanceFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const formData = ref({
  id: undefined as number | undefined,
  nickname: '',
  balance: '0',
  changeBalance: 0,
  changeType: 1,
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useBalanceFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = await formApi.getValues();
      const change = yuanToFen(data.changeBalance);
      if (!Number.isFinite(change) || change <= 0) {
        ElMessage.error('变动余额必须大于 0');
        return;
      }
      if (yuanToFen(data.balance) + change * data.changeType < 0) {
        ElMessage.error('变动后余额不能小于 0');
        return;
      }
      // 提交请求
      await updateWalletBalance({
        userId: data.id!,
        balance: yuanToFen(data.changeBalance) * data.changeType,
      });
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
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const user = await getUser(data.id);
      if (!user?.id) {
        return;
      }
      const wallet = await getWallet({ userId: user.id });
      formData.value.id = user.id;
      formData.value.nickname = user.nickname || '';
      formData.value.balance = formatFenToYuan(wallet.balance);
      formData.value.changeType = 1; // 默认增加余额
      formData.value.changeBalance = 0; // 变动余额默认 0
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-1/3" :title="$t('ui.actionTitle.edit', ['用户余额'])">
    <Form class="mx-4" />
  </Modal>
</template>
