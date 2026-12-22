<!-- 会议室新增和编辑表单 -->
<script lang="ts" setup>
import type {
  OaMeetingRoomRespVO,
  OaMeetingRoomSaveReqVO,
} from '#/api/oa/meetingroom/room';
import type { UserRespVO } from '#/api/system/user';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createMeetingRoom,
  getMeetingRoom,
  updateMeetingRoom,
} from '#/api/oa/meetingroom/room';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}会议室`);
const formData = ref<OaMeetingRoomRespVO>();

/** 选择负责人，回显联系方式 */
function handleManagerChange(user: undefined | UserRespVO | UserRespVO[]) {
  formApi.setFieldValue(
    'managerPhone',
    user && !Array.isArray(user) ? user.mobile : undefined,
  );
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema({ onManagerChange: handleManagerChange }),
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
      // 提交表单
      const data = (await formApi.getValues()) as OaMeetingRoomSaveReqVO;
      await (formData.value?.id
        ? updateMeetingRoom(data)
        : createMeetingRoom(data));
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
    const data = modalApi.getData() as OaMeetingRoomRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getMeetingRoom(data.id);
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
  <Modal :title="title" class="w-2/3">
    <Form class="mx-4" />
  </Modal>
</template>
