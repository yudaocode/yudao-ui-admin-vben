<!-- 维修工单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesDvRepairRespVO,
  MesDvRepairSaveReqVO,
} from '#/api/mes/dv/repair';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { MesDvRepairResultEnum, MesDvRepairStatusEnum } from '@vben/constants';

import { Button, message, Popconfirm } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  confirmRepair,
  createRepair,
  finishRepair,
  getRepair,
  submitRepair,
  updateRepair,
} from '#/api/mes/dv/repair';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import LineList from './line-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看维修工单';
  }
  if (formType.value === 'confirm') {
    return '完成维修';
  }
  if (formType.value === 'finish') {
    return '验收维修';
  }
  return formType.value === 'update' ? '修改维修工单' : '新增维修工单';
});
const formData = ref<MesDvRepairRespVO>();
const isDetail = computed(() => formType.value === 'detail');
const isLineReadonly = computed(() =>
  ['confirm', 'detail', 'finish'].includes(formType.value),
); // 明细只读：完成维修/验收/详情态明细均不可编辑
const isFormDisabled = computed(() =>
  ['detail', 'finish'].includes(formType.value),
); // 整表禁用：仅详情/验收态；完成维修态需放开 finishDate，故单头只读改由 schema 逐字段控制
const canSubmit = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesDvRepairStatusEnum.PREPARE,
);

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

/** 提交维修工单 */
async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid || !formData.value?.id) {
    return;
  }
  await doSubmit();
}

/** 执行维修工单提交 */
async function doSubmit() {
  modalApi.lock();
  try {
    // 先保存再提交
    await updateRepair((await formApi.getValues()) as MesDvRepairSaveReqVO);
    await submitRepair(formData.value!.id);
    await modalApi.close();
    // 发送操作成功的事件
    emit('success');
    message.success('提交成功');
  } finally {
    modalApi.unlock();
  }
}

/** 完成维修 */
async function handleConfirm() {
  const { valid } = await formApi.validate();
  if (!valid || !formData.value?.id) {
    return;
  }
  const values = (await formApi.getValues()) as MesDvRepairSaveReqVO;
  await doConfirm(values);
}

/** 执行完成维修 */
async function doConfirm(values: MesDvRepairSaveReqVO) {
  modalApi.lock();
  try {
    await confirmRepair({
      id: formData.value!.id,
      finishDate: values.finishDate as Date,
    });
    await modalApi.close();
    // 发送操作成功的事件
    emit('success');
    message.success($t('ui.actionMessage.operationSuccess'));
  } finally {
    modalApi.unlock();
  }
}

/** 验收维修 */
async function handleFinish(result: number) {
  if (!formData.value?.id) {
    return;
  }
  await doFinish(result);
}

/** 执行维修验收 */
async function doFinish(result: number) {
  modalApi.lock();
  try {
    await finishRepair(formData.value!.id, result);
    await modalApi.close();
    // 发送操作成功的事件
    emit('success');
    message.success($t('ui.actionMessage.operationSuccess'));
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (
      isDetail.value ||
      formType.value === 'confirm' ||
      formType.value === 'finish'
    ) {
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
      const data = (await formApi.getValues()) as MesDvRepairSaveReqVO;
      // 提交请求
      if (formType.value === 'create') {
        const id = await createRepair(data);
        formData.value = {
          ...data,
          id: id as number,
          status: MesDvRepairStatusEnum.PREPARE,
        } as MesDvRepairRespVO;
        await formApi.setFieldValue('id', id);
        formType.value = 'update';
        formApi.setState({ schema: useFormSchema('update', formApi) });
      } else {
        await updateRepair(data);
        formData.value = { ...formData.value, ...data } as MesDvRepairRespVO;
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
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(data.formType, formApi) });
    formApi.setDisabled(isFormDisabled.value);
    modalApi.setState({
      showConfirmButton: ['create', 'update'].includes(formType.value),
    });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getRepair(data.id);
      if (!detail) {
        message.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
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
    <LineList
      v-if="formData?.id"
      :disabled="isLineReadonly"
      :repair-id="formData.id"
    />
    <template #prepend-footer>
      <div class="flex flex-auto items-center gap-2">
        <Popconfirm
          v-if="canSubmit"
          title="确认提交该维修工单？提交后将不能修改。"
          @confirm="handleSubmit"
        >
          <Button type="primary">提交</Button>
        </Popconfirm>
        <Popconfirm
          v-if="formType === 'confirm'"
          title="确认完成维修？完成后进入待验收。"
          @confirm="handleConfirm"
        >
          <Button type="primary">完成维修</Button>
        </Popconfirm>
        <Popconfirm
          v-if="formType === 'finish'"
          title="确认验收通过？"
          @confirm="handleFinish(MesDvRepairResultEnum.PASS)"
        >
          <Button type="primary">验收通过</Button>
        </Popconfirm>
        <Popconfirm
          v-if="formType === 'finish'"
          title="确认验收不通过？"
          @confirm="handleFinish(MesDvRepairResultEnum.FAIL)"
        >
          <Button>不通过</Button>
        </Popconfirm>
      </div>
    </template>
  </Modal>
</template>
