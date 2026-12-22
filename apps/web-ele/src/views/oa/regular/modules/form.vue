<!-- 转正申请新增和编辑表单 -->
<script lang="ts" setup>
import type {
  OaRegularApplyRespVO,
  OaRegularApplySaveReqVO,
} from '#/api/oa/regular';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import dayjs from 'dayjs';
import { ElInput, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createRegularApply,
  getRegularApply,
  updateRegularApply,
} from '#/api/oa/regular';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}转正申请`);
const formData = ref<OaRegularApplyRespVO>();

const rangeTimes = ref<{ endTime?: Date; startTime?: Date }>({}); // 起止时间，用于计算天数
const days = computed(() => {
  if (!rangeTimes.value.startTime || !rangeTimes.value.endTime) {
    return undefined;
  }
  const value = dayjs(Number(rangeTimes.value.endTime)).diff(
    dayjs(Number(rangeTimes.value.startTime)),
    'day',
    true,
  );
  return Math.ceil(value);
}); // 按起止时间差计算天数，不足一天向上取整（时间戳单位为毫秒）

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange(values) {
    rangeTimes.value = {
      startTime: values.startTime,
      endTime: values.endTime,
    };
  },
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = (await formApi.getValues()) as OaRegularApplySaveReqVO;
      await (formData.value?.id
        ? updateRegularApply(data)
        : createRegularApply(data));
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
      rangeTimes.value = {};
      return;
    }
    const data = modalApi.getData() as OaRegularApplyRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getRegularApply(data.id);
      rangeTimes.value = {
        startTime: formData.value.startTime,
        endTime: formData.value.endTime,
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
  <Modal :title="title" class="w-[800px]">
    <Form class="mx-4">
      <template #days>
        <ElInput :model-value="days" disabled class="w-full" />
      </template>
    </Form>
  </Modal>
</template>
