<!-- 任务新增和编辑表单 -->
<script lang="ts" setup>
import type { OaTaskRespVO, OaTaskSaveReqVO } from '#/api/oa/task';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import dayjs from 'dayjs';
import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createTask, getTask, updateTask } from '#/api/oa/task';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}任务`);
const formData = ref<OaTaskRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 80,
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
      // 校验任务时间
      const data = (await formApi.getValues()) as OaTaskSaveReqVO;
      if (Number(data.endTime) <= Number(data.startTime)) {
        ElMessage.error('结束时间必须晚于开始时间');
        return;
      }
      // 提交表单
      await (formData.value?.id ? updateTask(data) : createTask(data));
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
    // 新增时，初始化任务周期为当前时间起的一天
    const data = modalApi.getData() as OaTaskRespVO;
    if (!data || !data.id) {
      const startTime = dayjs().second(0).millisecond(0);
      await formApi.setValues({
        startTime: startTime.valueOf(),
        endTime: startTime.add(1, 'day').valueOf(),
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getTask(data.id);
      // 设置到 values
      await formApi.setValues({
        ...formData.value,
        receiverUserIds:
          formData.value.receivers?.map((receiver) => receiver.userId) || [],
      });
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
