<!-- 安灯呼叫新增、处置和详情表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesProAndonRecordCreateReqVO,
  MesProAndonRecordRespVO,
  MesProAndonRecordUpdateReqVO,
} from '#/api/mes/pro/andon/record';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { MesProAndonStatusEnum } from '@vben/constants';
import { useUserStore } from '@vben/stores';

import { ElButton, ElMessage, ElPopconfirm } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createAndonRecord,
  getAndonRecord,
  updateAndonRecord,
} from '#/api/mes/pro/andon/record';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const formType = ref<FormType>('create'); // 表单模式：新增 / 处置 / 详情
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看安灯呼叫';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}安灯呼叫`;
});
const formData = ref<MesProAndonRecordRespVO>();
const userStore = useUserStore();

const isUpdate = computed(() => formType.value === 'update'); // 是否处置模式

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

/** 处置：保存（保持 ACTIVE 状态） */
async function handleSave() {
  modalApi.lock();
  try {
    const values = (await formApi.getValues()) as MesProAndonRecordUpdateReqVO;
    await updateAndonRecord({
      handlerUserId: values.handlerUserId,
      handleTime: values.handleTime,
      id: formData.value?.id as number,
      remark: values.remark,
      status: MesProAndonStatusEnum.ACTIVE,
    });
    await modalApi.close();
    // 发送操作成功的事件
    emit('success');
    ElMessage.success('保存成功');
  } finally {
    modalApi.unlock();
  }
}

/** 处置：标记已处置（状态变为 HANDLED） */
async function handleFinish() {
  const values = (await formApi.getValues()) as MesProAndonRecordUpdateReqVO;
  if (!values.handleTime) {
    ElMessage.warning('标记已处置时，处置时间不能为空');
    return;
  }
  if (!values.handlerUserId) {
    ElMessage.warning('标记已处置时，处置人不能为空');
    return;
  }
  modalApi.lock();
  try {
    await updateAndonRecord({
      handlerUserId: values.handlerUserId,
      handleTime: values.handleTime,
      id: formData.value?.id as number,
      remark: values.remark,
      status: MesProAndonStatusEnum.HANDLED,
    });
    await modalApi.close();
    // 发送操作成功的事件
    emit('success');
    ElMessage.success('处置成功');
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (formType.value === 'detail') {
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
      const data = (await formApi.getValues()) as MesProAndonRecordCreateReqVO;
      // 提交请求
      await createAndonRecord(data);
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
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    modalApi.setState({ showConfirmButton: formType.value === 'create' });
    if (formType.value === 'create') {
      // 新增时，发起人默认为当前用户
      await formApi.setValues({ userId: userStore.userInfo?.id });
      return;
    }
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getAndonRecord(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      const initial: MesProAndonRecordRespVO = { ...formData.value };
      // 处置模式下，默认填充处置时间和处置人，方便快速保存
      if (isUpdate.value && !initial.handlerUserId) {
        initial.handlerUserId = userStore.userInfo?.id;
      }
      await formApi.setValues({
        ...initial,
        handleTime:
          isUpdate.value && !initial.handleTime
            ? Date.now()
            : initial.handleTime,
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
  <Modal :title="title" class="w-1/2">
    <Form class="mx-4" />
    <template #prepend-footer>
      <div
        v-if="isUpdate"
        class="flex flex-auto items-center justify-end gap-2"
      >
        <ElPopconfirm title="确认保存当前处置进度？" @confirm="handleSave">
          <template #reference>
            <ElButton type="primary">保存</ElButton>
          </template>
        </ElPopconfirm>
        <ElPopconfirm title="确认标记为已处置？" @confirm="handleFinish">
          <template #reference>
            <ElButton type="success">已处置</ElButton>
          </template>
        </ElPopconfirm>
      </div>
    </template>
  </Modal>
</template>
