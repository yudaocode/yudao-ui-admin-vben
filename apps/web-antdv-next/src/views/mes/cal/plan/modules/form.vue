<!-- 排班计划新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type { MesCalPlanRespVO, MesCalPlanSaveReqVO } from '#/api/mes/cal/plan';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { MesCalPlanStatusEnum } from '@vben/constants';

import { Button, message, Popconfirm, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  confirmPlan,
  createPlan,
  getPlan,
  updatePlan,
} from '#/api/mes/cal/plan';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ShiftList from './shift-list.vue';
import PlanTeamList from './team-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看排班计划';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}排班计划`;
});
const subTabsName = ref('shift'); // 当前资源页签
const planTabItems = [
  { key: 'shift', label: '班次' },
  { key: 'team', label: '班组' },
];
const formData = ref<MesCalPlanRespVO>();
const isDetail = computed(() => formType.value === 'detail'); // 是否查看模式
const canConfirm = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesCalPlanStatusEnum.PREPARE,
); // 是否可确认计划

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 100,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

/** 确认排班计划 */
async function handleConfirmPlan() {
  // 校验表单
  const { valid } = await formApi.validate();
  if (!valid || !formData.value?.id) {
    return;
  }
  modalApi.lock();
  try {
    const data = (await formApi.getValues()) as MesCalPlanSaveReqVO;
    await updatePlan(data);
    await confirmPlan(formData.value.id);
    await modalApi.close();
    // 发送操作成功的事件
    emit('success');
    message.success('确认成功');
  } finally {
    modalApi.unlock();
  }
}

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
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesCalPlanSaveReqVO;
      // 提交请求
      if (formType.value === 'create') {
        const id = await createPlan(data);
        formData.value = {
          ...data,
          id: id as number,
          status: MesCalPlanStatusEnum.PREPARE,
        } as MesCalPlanRespVO;
        await formApi.setFieldValue('id', id);
        formType.value = 'update';
      } else {
        await updatePlan(data);
        formData.value = { ...formData.value, ...data } as MesCalPlanRespVO;
      }
      // 发送操作成功的事件
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    subTabsName.value = 'shift';
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(data.formType, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getPlan(data.id);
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
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4" />
    <Tabs
      v-if="formType !== 'create' && formData?.id"
      v-model:active-key="subTabsName"
      :items="planTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <ShiftList
          v-if="item.key === 'shift'"
          :form-type="formType"
          :plan-id="formData.id"
        />
        <PlanTeamList
          v-else-if="item.key === 'team'"
          :form-type="formType"
          :plan-id="formData.id"
        />
      </template>
    </Tabs>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <Popconfirm
          v-if="canConfirm"
          title="确认该排班计划？确认后将不可修改或删除。"
          @confirm="handleConfirmPlan"
        >
          <Button type="primary">确认计划</Button>
        </Popconfirm>
      </div>
    </template>
  </Modal>
</template>
