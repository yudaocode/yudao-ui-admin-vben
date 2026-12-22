<!-- 盘点条件新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmStockTakingPlanParamRespVO,
  MesWmStockTakingPlanParamSaveReqVO,
} from '#/api/mes/wm/stocktaking/plan/param';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { MesWmStockTakingParamTypeEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createStockTakingPlanParam,
  getStockTakingPlanParam,
  updateStockTakingPlanParam,
} from '#/api/mes/wm/stocktaking/plan/param';
import { $t } from '#/locales';

import { useParamFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formId.value ? '编辑' : '新增'}盘点条件`);
const formId = ref<number>(); // 当前编辑的条件编号
const planId = ref<number>(); // 所属盘点方案编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1',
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
      const values =
        (await formApi.getValues()) as MesWmStockTakingPlanParamSaveReqVO;
      // 质量状态校验 valueCode，其余类型校验 valueId
      const valueValid =
        values.type === MesWmStockTakingParamTypeEnum.QUALITY_STATUS
          ? !!values.valueCode
          : values.valueId !== null && values.valueId !== undefined;
      if (!valueValid) {
        ElMessage.warning('请选择条件值');
        return;
      }
      const data = {
        ...values,
        id: formId.value,
        planId: planId.value,
      } as MesWmStockTakingPlanParamRespVO;
      // 提交请求
      await (formId.value
        ? updateStockTakingPlanParam(data)
        : createStockTakingPlanParam(data));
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
      formId.value = undefined;
      return;
    }
    formApi.setState({ schema: useParamFormSchema(formApi) });
    const data = modalApi.getData() as { id?: number; planId: number };
    planId.value = data.planId;
    formId.value = data.id;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const param = await getStockTakingPlanParam(data.id);
      await formApi.setValues(param);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
  </Modal>
</template>
