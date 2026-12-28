<!-- 点检保养方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesDvCheckPlanRespVO,
  MesDvCheckPlanSaveReqVO,
} from '#/api/mes/dv/check-plan';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE, MesDvCheckPlanStatusEnum } from '@vben/constants';

import { message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  createCheckPlan,
  getCheckPlan,
  updateCheckPlan,
} from '#/api/mes/dv/check-plan';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import MachineryList from './machinery-list.vue';
import SubjectList from './subject-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const subTabsName = ref('machinery');
const checkPlanTabItems = [
  { key: 'machinery', label: '设备' },
  { key: 'subject', label: '项目' },
];
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看点检保养方案';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}点检保养方案`;
});
const formData = ref<MesDvCheckPlanRespVO>();
const isDetail = computed(() => formType.value === 'detail');

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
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
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesDvCheckPlanSaveReqVO;
      // 提交请求
      if (formType.value === 'create') {
        const id = await createCheckPlan(data);
        formData.value = {
          ...data,
          id: id as number,
          status: MesDvCheckPlanStatusEnum.PREPARE,
        } as MesDvCheckPlanRespVO;
        await formApi.setValues({
          id,
          status: MesDvCheckPlanStatusEnum.PREPARE,
        });
        formType.value = 'update';
      } else {
        await updateCheckPlan(data);
        formData.value = { ...formData.value, ...data } as MesDvCheckPlanRespVO;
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
    subTabsName.value = 'machinery';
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
      formData.value = await getCheckPlan(data.id);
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
    <Form class="mx-4">
      <template #status="{ modelValue }">
        <DictTag
          :type="DICT_TYPE.MES_DV_CHECK_PLAN_STATUS"
          :value="modelValue"
        />
      </template>
    </Form>
    <Tabs
      v-if="formType !== 'create' && formData?.id"
      v-model:active-key="subTabsName"
      :items="checkPlanTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <MachineryList
          v-if="item.key === 'machinery'"
          :form-type="formType"
          :plan-id="formData.id"
        />
        <SubjectList
          v-else-if="item.key === 'subject'"
          :form-type="formType"
          :plan-id="formData.id"
          :plan-type="formData.type"
        />
      </template>
    </Tabs>
  </Modal>
</template>
