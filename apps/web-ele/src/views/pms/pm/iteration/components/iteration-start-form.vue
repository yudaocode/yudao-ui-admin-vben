<script lang="ts" setup>
import type { PmsIterationRespVO } from '#/api/pms/pm/iteration';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { startIteration } from '#/api/pms/pm/iteration';

import { useIterationStartFormSchema } from '../list/data';

defineOptions({ name: 'PmsIterationStartForm' });

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 92,
  },
  layout: 'horizontal',
  schema: useIterationStartFormSchema(),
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
      const data = modalApi.getData() as PmsIterationRespVO;
      const values = await formApi.getValues();
      await startIteration({
        id: data.id!,
        startTime: Number(values.timeRange[0]),
        endTime: Number(values.timeRange[1]),
      });
      ElMessage.success('迭代已开始');
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as PmsIterationRespVO;
    await formApi.setValues({
      timeRange:
        data.startTime && data.endTime
          ? [String(data.startTime), String(data.endTime)]
          : [],
    });
  },
});
</script>

<template>
  <Modal title="开始迭代" class="w-[520px]">
    <Form class="mx-4" />
  </Modal>
</template>
