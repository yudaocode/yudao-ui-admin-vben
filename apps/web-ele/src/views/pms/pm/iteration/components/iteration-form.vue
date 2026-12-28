<script lang="ts" setup>
import type { PmsIterationSaveReqVO } from '#/api/pms/pm/iteration';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createIteration,
  getIteration,
  updateIteration,
} from '#/api/pms/pm/iteration';

import { useIterationFormSchema } from '../list/data';

defineOptions({ name: 'PmsIterationForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新建'}迭代`);
const formData = ref<PmsIterationSaveReqVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 92,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useIterationFormSchema(() => formData.value?.projectId),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  class: 'w-[720px]',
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
      const data = {
        ...formData.value,
        ...values,
      } as PmsIterationSaveReqVO;
      if (data.id) {
        await updateIteration(data);
        ElMessage.success('更新成功');
      } else {
        await createIteration(data);
        ElMessage.success('创建成功');
      }
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as {
      id?: number;
      projectId: number;
    };
    // 重置表单，新增时只携带项目编号
    formData.value = {
      id: data.id,
      name: '',
      projectId: data.projectId,
    };
    await formApi.reset();
    modalApi.lock();
    try {
      if (data.id) {
        formData.value = await getIteration(data.id);
        await formApi.setValues(formData.value);
      }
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
  <Modal :title="title">
    <Form class="mx-4" />
  </Modal>
</template>
