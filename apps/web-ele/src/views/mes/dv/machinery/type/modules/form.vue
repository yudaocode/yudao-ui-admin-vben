<!-- 设备类型新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesDvMachineryTypeRespVO,
  MesDvMachineryTypeSaveReqVO,
} from '#/api/mes/dv/machinery/type';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createMachineryType,
  getMachineryType,
  updateMachineryType,
} from '#/api/mes/dv/machinery/type';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}设备类型`);
const formData = ref<MesDvMachineryTypeRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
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
      const data = (await formApi.getValues()) as MesDvMachineryTypeSaveReqVO;
      // 提交请求
      await (formData.value?.id
        ? updateMachineryType(data)
        : createMachineryType(data));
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
    const data = modalApi.getData() as MesDvMachineryTypeRespVO;
    formApi.setState({
      schema: useFormSchema(data?.id ? 'update' : 'create', formApi),
    });
    if (!data || !data.id) {
      formData.value = data || undefined;
      if (data) {
        // 新增下级时，预设上级类型
        await formApi.setValues(data);
      }
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getMachineryType(data.id);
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
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>
