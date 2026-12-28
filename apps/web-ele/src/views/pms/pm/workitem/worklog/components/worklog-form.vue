<script lang="ts" setup>
import type { PmsWorkItemWorkLogSaveReqVO } from '#/api/pms/pm/workitem/worklog';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createWorkItemWorkLog,
  getWorkItemWorkLog,
  updateWorkItemWorkLog,
} from '#/api/pms/pm/workitem/worklog';

import { useWorkLogFormSchema } from '../data';

defineOptions({ name: 'PmsWorkItemWorkLogForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '登记'}工时`);
const formData = ref<PmsWorkItemWorkLogSaveReqVO>();
const currentRemainingHours = ref(0); // 打开时工作项的剩余工时

/** 根据投入工时建议剩余工时 */
async function handleActualHoursChange(actualHours?: number) {
  if (formData.value?.id) {
    return;
  }
  await formApi.setFieldValue(
    'remainingHours',
    Math.max(currentRemainingHours.value - (actualHours ?? 0), 0),
  );
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 96,
  },
  layout: 'horizontal',
  schema: useWorkLogFormSchema(handleActualHoursChange),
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
      const data: PmsWorkItemWorkLogSaveReqVO = {
        id: formData.value?.id,
        workItemId: formData.value?.workItemId ?? 0,
        actualHours: values.actualHours,
        remainingHours: values.remainingHours,
        description: values.description,
      };
      await (formData.value?.id
        ? updateWorkItemWorkLog(data)
        : createWorkItemWorkLog(data));
      await modalApi.close();
      emit('success');
      ElMessage.success(formData.value?.id ? '更新成功' : '登记成功');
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
      remainingHours?: number;
      workItemId: number;
    };
    currentRemainingHours.value = data.remainingHours ?? 0;
    if (!data.id) {
      formData.value = {
        workItemId: data.workItemId,
        actualHours: 1,
        remainingHours: 0,
        description: '',
      };
      await formApi.setValues({
        actualHours: 1,
        remainingHours: Math.max(currentRemainingHours.value - 1, 0),
        description: '',
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getWorkItemWorkLog(data.id);
      await formApi.setValues(formData.value);
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-[520px]">
    <Form class="mx-4" />
  </Modal>
</template>
