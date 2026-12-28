<!-- 用印申请新增和编辑表单 -->
<script lang="ts" setup>
import type { OaSealRespVO } from '#/api/oa/seal';
import type {
  OaSealApplyRespVO,
  OaSealApplySaveReqVO,
} from '#/api/oa/seal/apply';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSealApply,
  getSealApply,
  updateSealApply,
} from '#/api/oa/seal/apply';
import { $t } from '#/locales';

import { SealSelect } from '../../components';
import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}用印申请`);
const formData = ref<OaSealApplyRespVO>();

const selectedSeal = ref<OaSealRespVO>(); // 已选印章，用于回显

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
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
      // 保存草稿，提交审批由列表单独操作
      const data = (await formApi.getValues()) as OaSealApplySaveReqVO;
      await (formData.value?.id
        ? updateSealApply(data)
        : createSealApply(data));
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
      selectedSeal.value = undefined;
      return;
    }
    const data = modalApi.getData() as OaSealApplyRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getSealApply(data.id);
      // 回显申请关联的印章
      selectedSeal.value = {
        id: formData.value.sealId,
        no: formData.value.sealNo,
        name: formData.value.sealName,
      };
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
  <Modal :title="title" class="w-[900px]">
    <Form class="mx-4">
      <template #sealId="slotProps">
        <SealSelect
          :model-value="slotProps.componentField.modelValue"
          :selected-seal="selectedSeal"
          class="w-full"
          @update:model-value="slotProps.componentField['onUpdate:modelValue']"
        />
      </template>
    </Form>
  </Modal>
</template>
