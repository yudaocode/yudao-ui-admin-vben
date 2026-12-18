<!-- 联系人新增和编辑表单 -->
<script lang="ts" setup>
import type { CrmContactRespVO, CrmContactSaveReqVO } from '#/api/crm/contact';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { createContact, getContact, updateContact } from '#/api/crm/contact';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}联系人`);
const formData = ref<Partial<CrmContactRespVO>>();
const customerLocked = ref(false); // 带客户编号新增时，锁定客户选择

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(customerLocked),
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
      const data = (await formApi.getValues()) as CrmContactSaveReqVO;
      await (formData.value?.id ? updateContact(data) : createContact(data));
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      customerLocked.value = false;
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as CrmContactRespVO;
    customerLocked.value = !data?.id && !!data?.customerId;
    if (!data) {
      return;
    }
    if (data.id) {
      formData.value = { id: data.id };
    }
    modalApi.lock();
    try {
      formData.value = data.id ? await getContact(data.id) : data;
      await formApi.setValues(formData.value);
    } catch {
      // 请求层已提示错误；onOpenChange 不被等待，这里只关闭弹窗
      await modalApi.close();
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
