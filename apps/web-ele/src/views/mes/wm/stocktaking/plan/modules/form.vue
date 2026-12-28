<!-- 盘点方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesWmStockTakingPlanRespVO,
  MesWmStockTakingPlanSaveReqVO,
} from '#/api/mes/wm/stocktaking/plan';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { MesWmStockTakingTypeEnum } from '@vben/constants';

import { ElDivider, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createStockTakingPlan,
  getStockTakingPlan,
  updateStockTakingPlan,
} from '#/api/mes/wm/stocktaking/plan';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ParamList from './param-list.vue';

const emit = defineEmits<{ success: [] }>();
const formType = ref<FormType>('create');

const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看盘点方案';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}盘点方案`;
});

const formData = ref<MesWmStockTakingPlanRespVO>();
const isDetail = computed(() => formType.value === 'detail');
const showParam = computed(
  () =>
    (formType.value === 'detail' || formType.value === 'update') &&
    !!formData.value?.id,
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (isDetail.value) {
      await modalApi.close();
      return;
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    if (
      values.type === MesWmStockTakingTypeEnum.DYNAMIC &&
      Number(values.endTime) <= Number(values.startTime)
    ) {
      ElMessage.warning('结束时间必须晚于开始时间');
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesWmStockTakingPlanSaveReqVO;
      // 提交请求
      if (formData.value?.id) {
        await updateStockTakingPlan({ ...data, id: formData.value.id });
        await modalApi.close();
        // 发送操作成功的事件
        emit('success');
        ElMessage.success($t('ui.actionMessage.operationSuccess'));
      } else {
        // 新增成功后切换为编辑态，继续维护盘点参数
        const id = await createStockTakingPlan(data);
        formData.value = { ...data, id } as MesWmStockTakingPlanRespVO;
        await formApi.setFieldValue('id', id);
        formType.value = 'update';
        // 发送操作成功的事件
        emit('success');
        ElMessage.success($t('ui.actionMessage.operationSuccess'));
      }
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getStockTakingPlan(data.id);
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
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
    <!-- 编辑或详情时展示盘点参数 -->
    <template v-if="showParam">
      <ElDivider>盘点参数</ElDivider>
      <div class="mx-4">
        <ParamList :disabled="isDetail" :plan-id="formData!.id!" />
      </div>
    </template>
  </Modal>
</template>
