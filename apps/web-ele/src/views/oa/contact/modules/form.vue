<!-- 联系人新增和编辑表单 -->
<script lang="ts" setup>
import type { OaContactRespVO, OaContactSaveReqVO } from '#/api/oa/contact';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createContact, getContact, updateContact } from '#/api/oa/contact';
import { getSimpleContactCategoryList } from '#/api/oa/contact/category';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}外部联系人`,
);
const formData = ref<OaContactRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 90,
  },
  wrapperClass: 'grid-cols-2',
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
    try {
      // 提交表单
      const data = (await formApi.getValues()) as OaContactSaveReqVO;
      await (formData.value?.id ? updateContact(data) : createContact(data));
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
      formData.value = undefined;
      return;
    }
    modalApi.lock();
    try {
      // 加载分类选项
      const categories = await getSimpleContactCategoryList();
      formApi.updateSchema([
        {
          fieldName: 'categoryId',
          componentProps: {
            options: categories.map((item) => ({
              label: item.name,
              value: item.id,
            })),
          },
        },
      ]);
      // 修改时，加载联系人数据
      const data = modalApi.getData() as OaContactRespVO;
      if (!data || !data.id) {
        return;
      }
      formData.value = await getContact(data.id);
      // 设置到 values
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
  <Modal :title="title" class="w-2/3">
    <Form class="mx-4" />
  </Modal>
</template>
