<script lang="ts" setup>
import type { PmsWorkItemLabelSaveReqVO } from '#/api/pms/pm/workitem/label';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createWorkItemLabel,
  getWorkItemLabelList,
  updateWorkItemLabel,
} from '#/api/pms/pm/workitem/label';

import { useLabelFormSchema } from '../data';

defineOptions({ name: 'PmsWorkItemLabelForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}标签`);
const formData = ref<PmsWorkItemLabelSaveReqVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useLabelFormSchema(),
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
      // id 不属于表单 schema，setValues 会过滤，需要从表单外保存的对象取回
      const data: PmsWorkItemLabelSaveReqVO = {
        id: formData.value?.id,
        name: values.name,
        color: values.color,
      };
      await (formData.value?.id
        ? updateWorkItemLabel(data)
        : createWorkItemLabel(data));
      await modalApi.close();
      emit('success');
      ElMessage.success(formData.value?.id ? '更新成功' : '创建成功');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      formData.value = undefined;
      await formApi.setValues({ name: '', color: '#409EFF' });
      return;
    }
    // 标签没有独立的详情接口，通过列表反查标签详情
    const labels = await getWorkItemLabelList();
    const label = labels.find((item) => item.id === data.id);
    formData.value = label;
    await formApi.setValues(label ?? { name: '', color: '#409EFF' });
  },
});
</script>

<template>
  <Modal :title="title" class="w-[460px]">
    <Form class="mx-4" />
  </Modal>
</template>
