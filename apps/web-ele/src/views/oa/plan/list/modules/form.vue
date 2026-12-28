<!-- 工作计划新增和编辑表单 -->
<script lang="ts" setup>
import type { OaPlanRespVO, OaPlanSaveReqVO } from '#/api/oa/plan';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { OA_PLAN_TYPE } from '@vben/constants';

import dayjs from 'dayjs';
import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createPlan, getPlan, updatePlan } from '#/api/oa/plan';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}工作计划`);
const formData = ref<OaPlanRespVO>();

let syncingPeriod = false;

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
  async handleValuesChange(values, changedFields) {
    // 切换计划类型时，按日、周、月初始化计划周期
    if (!syncingPeriod && changedFields.includes('type')) {
      await initPlanPeriod(values.type);
    }
  },
});

/** 按日、周、月计划初始化周期，用户仍可手动调整起止时间 */
async function initPlanPeriod(type: number) {
  const beginTime = dayjs().second(0).millisecond(0);
  let endTime = beginTime.add(1, 'month');
  if (type === OA_PLAN_TYPE.DAY) {
    endTime = beginTime.add(1, 'day');
  } else if (type === OA_PLAN_TYPE.WEEK) {
    endTime = beginTime.add(7, 'day');
  }
  syncingPeriod = true;
  try {
    await formApi.setValues({
      startTime: beginTime.valueOf(),
      endTime: endTime.valueOf(),
    });
  } finally {
    syncingPeriod = false;
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 校验计划时间
      const data = (await formApi.getValues()) as OaPlanSaveReqVO;
      if (Number(data.endTime) <= Number(data.startTime)) {
        ElMessage.error('结束时间必须晚于开始时间');
        return;
      }
      // 提交表单
      await (formData.value?.id ? updatePlan(data) : createPlan(data));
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
    // 加载数据
    const data = modalApi.getData() as OaPlanRespVO;
    if (!data || !data.id) {
      // 新增时，按默认计划类型初始化周期
      await initPlanPeriod(OA_PLAN_TYPE.DAY);
      return;
    }
    modalApi.lock();
    try {
      // 编辑加载数据期间不触发计划周期初始化，避免覆盖已保存的起止时间
      syncingPeriod = true;
      formData.value = await getPlan(data.id);
      formData.value.fileUrls ??= [];
      // 设置到 values
      await formApi.setValues(formData.value);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      syncingPeriod = false;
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
