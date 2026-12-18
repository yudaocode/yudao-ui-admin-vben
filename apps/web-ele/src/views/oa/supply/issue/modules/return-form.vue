<script lang="ts" setup>
import type {
  OaSupplyIssueRespVO,
  OaSupplyReturnReqVO,
} from '#/api/oa/supply/issue';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { returnSupplyApplyItem } from '#/api/oa/supply/issue';

import { useReturnFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const formData = ref<OaSupplyIssueRespVO>();
const getTitle = computed(() => `归还确认 - ${formData.value?.itemName || ''}`);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useReturnFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const id = formData.value?.id;
    const { quantity, returnRemark } =
      await formApi.getValues<Partial<OaSupplyReturnReqVO>>();
    if (id === undefined || quantity === undefined) {
      return;
    }
    modalApi.lock();
    // 提交表单
    try {
      await returnSupplyApplyItem({ id, quantity, returnRemark });
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success('归还确认成功');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    // 设置当前归还明细，默认归还剩余数量
    const data = modalApi.getData() as OaSupplyIssueRespVO;
    formData.value = data;
    const remainQuantity =
      (data.issuedQuantity || 0) - (data.returnedQuantity || 0);
    await formApi.updateSchema([
      {
        fieldName: 'quantity',
        componentProps: {
          min: 1,
          max: remainQuantity,
          precision: 0,
          controlsPosition: 'right',
          placeholder: '请输入归还数量',
        },
      },
    ]);
    await formApi.setValues({
      ...data,
      quantity: remainQuantity,
      returnRemark: '',
    });
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[550px]">
    <Form class="mx-4" />
  </Modal>
</template>
