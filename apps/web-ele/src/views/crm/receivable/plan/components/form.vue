<!-- 回款计划新增和编辑表单 -->
<script lang="ts" setup>
import type {
  CrmReceivablePlanRespVO,
  CrmReceivablePlanSaveReqVO,
} from '#/api/crm/receivable/plan';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import {
  createReceivablePlan,
  getReceivablePlan,
  updateReceivablePlan,
} from '#/api/crm/receivable/plan';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}回款计划`);
const formData = ref<CrmReceivablePlanRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: [],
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
      const data = (await formApi.getValues()) as CrmReceivablePlanSaveReqVO;
      await (formData.value?.id
        ? updateReceivablePlan(data)
        : createReceivablePlan(data));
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
    formApi.setState({ schema: useFormSchema(formApi) });
    const data = modalApi.getData() as CrmReceivablePlanRespVO;
    if (!data || !data.id) {
      await formApi.setValues(data);
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getReceivablePlan(data.id);
      await formApi.setValues(formData.value);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
