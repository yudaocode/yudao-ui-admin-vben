<!-- 节假日新增和编辑表单 -->
<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createAttendanceHoliday,
  getAttendanceHoliday,
  updateAttendanceHoliday,
} from '#/api/hrm/attendance/holiday';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

defineOptions({ name: 'HrmAttendanceHolidayForm' });

const emit = defineEmits<{
  success: [];
}>();

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 88 },
  layout: 'horizontal',
  schema: useFormSchema(),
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
      const values = await formApi.getValues();
      await (values.id
        ? updateAttendanceHoliday(values as any)
        : createAttendanceHoliday(values as any));
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    if (!isOpen) {
      return;
    }
    const { id } = modalApi.getData() as { id?: number };
    modalApi.setState({
      title: id ? '编辑节假日' : '新增节假日',
    });
    await formApi.reset();
    if (!id) {
      return;
    }
    try {
      await formApi.setValues(await getAttendanceHoliday(id));
    } catch (error) {
      await modalApi.close();
      throw error;
    }
  },
});
</script>

<template>
  <Modal class="w-[520px]">
    <Form class="mx-4" />
  </Modal>
</template>
