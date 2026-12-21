<!-- 生产任务新增和编辑表单 -->
<script lang="ts" setup>
import type { MesProTaskRespVO, MesProTaskSaveReqVO } from '#/api/mes/pro/task';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createTask, getTask, updateTask } from '#/api/mes/pro/task';
import { $t } from '#/locales';

import { useTaskFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}生产任务`);
const formData = ref<Partial<MesProTaskRespVO>>();
const context = ref<{
  colorCode?: string;
  itemId?: number;
  processId?: number;
  routeId?: number;
  workOrderId?: number;
}>({}); // 新增任务时的工单 / 工序上下文

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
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
      const data = (await formApi.getValues()) as MesProTaskSaveReqVO;
      // 提交请求
      await (formData.value?.id
        ? updateTask({ ...formData.value, ...data })
        : createTask({ ...context.value, ...data }));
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
      context.value = {};
      return;
    }
    formApi.setState({ schema: useTaskFormSchema(formApi) });
    const data = modalApi.getData() as {
      colorCode?: string;
      id?: number;
      itemId?: number;
      processId?: number;
      routeId?: number;
      workOrderId?: number;
    };
    if (data?.id) {
      modalApi.lock();
      try {
        const detail = await getTask(data.id);
        if (!detail) {
          ElMessage.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        formData.value = detail;
        await formApi.setValues(formData.value);
      } catch {
        await modalApi.close();
      } finally {
        modalApi.unlock();
      }
      return;
    }
    context.value = {
      colorCode: data.colorCode,
      itemId: data.itemId,
      processId: data.processId,
      routeId: data.routeId,
      workOrderId: data.workOrderId,
    };
    await formApi.setValues({
      colorCode: data.colorCode || '#00AEF3',
      duration: 1,
    });
  },
});
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
  </Modal>
</template>
