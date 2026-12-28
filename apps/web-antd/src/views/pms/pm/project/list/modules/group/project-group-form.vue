<!-- 项目分组新增和编辑表单 -->
<script lang="ts" setup>
import type {
  PmsProjectGroupRespVO,
  PmsProjectGroupSaveReqVO,
} from '#/api/pms/pm/project/group';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createProjectGroup,
  updateProjectGroup,
} from '#/api/pms/pm/project/group';

import { useFormSchema } from './data';

defineOptions({ name: 'PmsProjectGroupForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}分组`);
const formData = ref<PmsProjectGroupRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 92,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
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
      const values = await formApi.getValues();
      const data: PmsProjectGroupSaveReqVO = {
        id: formData.value?.id,
        name: values.name.trim(),
      };
      await (formData.value?.id
        ? updateProjectGroup(data)
        : createProjectGroup(data));
      await modalApi.close();
      emit('success');
      await message.success(formData.value?.id ? '更新成功' : '创建成功');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as PmsProjectGroupRespVO | undefined;
    formData.value = data;
    await formApi.setValues({ name: data?.name ?? '' });
  },
});
</script>

<template>
  <Modal :title="title" class="w-[520px]">
    <Form class="mx-4" />
  </Modal>
</template>
