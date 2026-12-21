<script lang="ts" setup>
import type {
  DeliveryPickUpBindReqVO,
  DeliveryPickUpStoreRespVO,
} from '#/api/mall/trade/delivery/pick-up-store';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  bindDeliveryPickUpStore,
  getDeliveryPickUpStore,
} from '#/api/mall/trade/delivery/pick-up-store';
import { $t } from '#/locales';

import { useBindFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const formData = ref<
  DeliveryPickUpStoreRespVO & Partial<DeliveryPickUpBindReqVO>
>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useBindFormSchema(),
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
      const data = (await formApi.getValues()) as DeliveryPickUpBindReqVO;
      await bindDeliveryPickUpStore(data);
      await modalApi.close();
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
    const data = modalApi.getData() as DeliveryPickUpBindReqVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const res = await getDeliveryPickUpStore(data.id);
      if (!res) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = res;
      formData.value.verifyUserIds = formData.value.verifyUsers?.map(
        (item: any) => item.id,
      );
      await formApi.setValues(formData.value);
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="绑定店员" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
