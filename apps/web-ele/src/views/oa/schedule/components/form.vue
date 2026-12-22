<script lang="ts" setup>
import type { OaScheduleRespVO, OaScheduleSaveReqVO } from '#/api/oa/schedule';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createSchedule, getSchedule, updateSchedule } from '#/api/oa/schedule';
import { $t } from '#/locales';

import { useFormSchema } from '../list/data';

defineOptions({ name: 'OaScheduleForm' });

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}日程`);
const formData = ref<OaScheduleRespVO>();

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
      // 校验日程时间
      const data = (await formApi.getValues()) as OaScheduleSaveReqVO;
      if (Number(data.endTime) <= Number(data.startTime)) {
        ElMessage.error('结束时间必须晚于开始时间');
        return;
      }
      // 提交表单
      await (formData.value?.id ? updateSchedule(data) : createSchedule(data));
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
    const data = modalApi.getData() as OaScheduleRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getSchedule(data.id);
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
  <Modal :title="title" class="w-1/2">
    <Form class="mx-4" />
  </Modal>
</template>
