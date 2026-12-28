<!-- 离职申请新增和编辑表单 -->
<script lang="ts" setup>
import type {
  OaResignApplyRespVO,
  OaResignApplySaveReqVO,
} from '#/api/oa/resign';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createResignApply,
  getResignApply,
  updateResignApply,
} from '#/api/oa/resign';
import { $t } from '#/locales';
import { UserDialogSelect } from '#/views/system/user/components';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}离职申请`);
const formData = ref<OaResignApplyRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  wrapperClass: 'grid-cols-1',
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
      const data = (await formApi.getValues()) as OaResignApplySaveReqVO;
      await (formData.value?.id
        ? updateResignApply(data)
        : createResignApply(data));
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
    const data = modalApi.getData() as OaResignApplyRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getResignApply(data.id);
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
  <Modal :title="title" class="w-[800px]">
    <Form class="mx-4">
      <template #handoverUserId="slotProps">
        <UserDialogSelect
          :model-value="slotProps.componentField.modelValue"
          placeholder="请选择工作交接人"
          @update:model-value="slotProps.componentField['onUpdate:modelValue']"
        />
      </template>
    </Form>
  </Modal>
</template>
