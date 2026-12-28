<!-- 会议室预定新增和编辑表单 -->
<script lang="ts" setup>
import type { OaMeetingRoomBookingRespVO } from '#/api/oa/meetingroom/booking';
import type { OaMeetingRoomRespVO } from '#/api/oa/meetingroom/room';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { ElInput, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createMeetingRoomBooking,
  getMeetingRoomBooking,
  updateMeetingRoomBooking,
} from '#/api/oa/meetingroom/booking';
import { $t } from '#/locales';

import { RoomSelectDialog } from '../../room/components';
import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}会议室预定`,
);
const formData = ref<OaMeetingRoomBookingRespVO>();
const roomName = ref(''); // 当前选择的会议室名称
const roomSelectDialogRef = ref<InstanceType<typeof RoomSelectDialog>>(); // 会议室选择弹窗

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

/** 选择会议室，回显名称和位置 */
function handleRoomSelect(rows: OaMeetingRoomRespVO[]) {
  const room = rows[0];
  if (!room) {
    return;
  }
  roomName.value = room.name || '';
  formApi.setValues({
    roomId: room.id,
    roomName: room.name,
    roomLocation: room.location,
  });
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = (await formApi.getValues()) as OaMeetingRoomBookingRespVO;
      await (formData.value?.id
        ? updateMeetingRoomBooking(data)
        : createMeetingRoomBooking(data));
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
      roomName.value = '';
      return;
    }
    const data = modalApi.getData() as OaMeetingRoomBookingRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getMeetingRoomBooking(data.id);
      roomName.value = formData.value.roomName || '';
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
    <Form class="mx-4">
      <template #roomId="slotProps">
        <ElInput
          class="cursor-pointer"
          :model-value="roomName"
          placeholder="请选择会议室"
          readonly
          @click="
            roomSelectDialogRef?.open(slotProps.componentField.modelValue)
          "
        >
          <template #suffix>
            <IconifyIcon class="size-4" icon="lucide:search" />
          </template>
        </ElInput>
      </template>
    </Form>
    <RoomSelectDialog ref="roomSelectDialogRef" @selected="handleRoomSelect" />
  </Modal>
</template>
