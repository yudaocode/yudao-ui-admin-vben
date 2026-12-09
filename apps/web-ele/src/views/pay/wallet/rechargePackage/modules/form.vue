<!-- 充值套餐新增和编辑表单 -->
<script lang="ts" setup>
import type {
  WalletRechargePackageRespVO,
  WalletRechargePackageUpdateReqVO,
} from '#/api/pay/wallet/recharge-package';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { fenToYuan, yuanToFen } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createWalletRechargePackage,
  getWalletRechargePackage,
  updateWalletRechargePackage,
} from '#/api/pay/wallet/recharge-package';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}充值套餐`);
const formData = ref<Partial<WalletRechargePackageRespVO>>();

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
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      // 提交请求，金额由元转为分
      const data =
        (await formApi.getValues()) as WalletRechargePackageUpdateReqVO;
      data.payPrice = yuanToFen(data.payPrice);
      data.bonusPrice = yuanToFen(data.bonusPrice);
      await (formData.value?.id
        ? updateWalletRechargePackage(data)
        : createWalletRechargePackage(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as { id?: number };
    if (!data?.id) return;
    modalApi.lock();
    try {
      const detail = await getWalletRechargePackage(data.id);
      // 金额由分转为元
      detail.payPrice = Number.parseFloat(fenToYuan(detail.payPrice));
      detail.bonusPrice = Number.parseFloat(fenToYuan(detail.bonusPrice));
      formData.value = detail;
      await formApi.setValues(detail);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-1/4">
    <Form class="mx-4" />
  </Modal>
</template>
