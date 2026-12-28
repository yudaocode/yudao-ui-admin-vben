<!-- 客户限制配置新增和编辑表单 -->
<script lang="ts" setup>
import type {
  CrmCustomerLimitConfigRespVO,
  CrmCustomerLimitConfigSaveReqVO,
} from '#/api/crm/customer/limit-config';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { LimitConfType } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createCustomerLimitConfig,
  getCustomerLimitConfig,
  updateCustomerLimitConfig,
} from '#/api/crm/customer/limit-config';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}客户限制配置`,
);
const formData = ref<CrmCustomerLimitConfigRespVO>();

const confType = ref<LimitConfType>(LimitConfType.CUSTOMER_LOCK_LIMIT);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(confType.value),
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
      const data =
        (await formApi.getValues()) as CrmCustomerLimitConfigSaveReqVO;
      await (formData.value?.id
        ? updateCustomerLimitConfig(data)
        : createCustomerLimitConfig(data));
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
    let data = modalApi.getData() as CrmCustomerLimitConfigRespVO;
    if (!data) {
      return;
    }
    if (data.type) {
      confType.value = data.type as LimitConfType;
    }
    formApi.setState({ schema: useFormSchema(confType.value) });
    modalApi.lock();
    try {
      if (data.id) {
        const detail = await getCustomerLimitConfig(data.id);
        if (!detail) {
          ElMessage.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        data = detail;
      }
      formData.value = data;
      await formApi.setValues(data);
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
