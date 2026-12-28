<!-- 点检记录新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesDvCheckRecordRespVO,
  MesDvCheckRecordSaveReqVO,
} from '#/api/mes/dv/check-record';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { MesDvCheckRecordStatusEnum } from '@vben/constants';

import { ElButton, ElMessage, ElPopconfirm } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createCheckRecord,
  getCheckRecord,
  submitCheckRecord,
  updateCheckRecord,
} from '#/api/mes/dv/check-record';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import LineList from './line-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看点检记录';
  }
  return formType.value === 'update' ? '修改点检记录' : '新增点检记录';
});
const formData = ref<MesDvCheckRecordRespVO>();
const isDetail = computed(() => formType.value === 'detail');
const canSubmit = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesDvCheckRecordStatusEnum.DRAFT,
);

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
  schema: useFormSchema(),
  showDefaultActions: false,
});

/** 提交点检记录 */
async function handleSubmit() {
  const { valid } = await formApi.validate();
  if (!valid || !formData.value?.id) {
    return;
  }

  modalApi.lock();
  try {
    // 先保存再提交
    await updateCheckRecord(
      (await formApi.getValues()) as MesDvCheckRecordSaveReqVO,
    );
    await submitCheckRecord(formData.value.id);
    await modalApi.close();
    // 发送操作成功的事件
    emit('success');
    ElMessage.success('提交成功');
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
      const data = (await formApi.getValues()) as MesDvCheckRecordSaveReqVO;
      // 提交请求
      if (formType.value === 'create') {
        const id = await createCheckRecord(data);
        formData.value = {
          ...data,
          id: id as number,
          status: MesDvCheckRecordStatusEnum.DRAFT,
        } as MesDvCheckRecordRespVO;
        await formApi.setFieldValue('id', id);
        formType.value = 'update';
      } else {
        await updateCheckRecord(data);
        formData.value = {
          ...formData.value,
          ...data,
        } as MesDvCheckRecordRespVO;
      }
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
      return;
    }
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getCheckRecord(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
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
      :disabled="isDetail"
      :record-id="formData.id"
    />
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <ElPopconfirm
          v-if="canSubmit"
          title="确认提交该点检记录？提交后将不能修改。"
          @confirm="handleSubmit"
        >
          <template #reference>
            <ElButton type="primary">提交</ElButton>
          </template>
        </ElPopconfirm>
      </div>
    </template>
  </Modal>
</template>
