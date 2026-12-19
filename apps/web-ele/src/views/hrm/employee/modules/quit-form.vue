<script lang="ts" setup>
import type { HrmEmployeeRespVO } from '#/api/hrm/employee';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import {
  HrmEmployeeEntryStatus,
  HrmEmployeeQuitReason,
  HrmEmployeeQuitReasonOptions,
  HrmEmployeeQuitType,
} from '@vben/constants';

import dayjs from 'dayjs';
import { ElMessage } from 'element-plus';

import { quitEmployee } from '#/api/hrm/employee';
import { getEmployeeQuitInfo } from '#/api/hrm/employee/quit-info';

import { useQuitFormSchema } from '../data';

defineOptions({ name: 'HrmEmployeeQuitForm' });

const emit = defineEmits<{
  success: [];
}>();

const [Form, formApi] = useVbenForm({
  commonConfig: { labelWidth: 'auto', componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useQuitFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  handleValuesChange(values, fieldsChanged) {
    if (!fieldsChanged.includes('type')) {
      return;
    }
    const reasonMatched = HrmEmployeeQuitReasonOptions.some(
      (item) => item.quitType === values.type && item.value === values.reason,
    );
    if (reasonMatched) {
      return;
    }
    const nextReason = HrmEmployeeQuitReasonOptions.find(
      (item) => item.quitType === values.type,
    )?.value;
    formApi.setFieldValue('reason', nextReason);
  },
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      await quitEmployee(await formApi.getValues());
      ElMessage.success('离职信息保存成功');
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const employee = modalApi.getData() as HrmEmployeeRespVO;
    if (!employee) {
      return;
    }
    const isLeft = employee.entryStatus === HrmEmployeeEntryStatus.LEFT;
    modalApi.setState({ title: isLeft ? '修改离职信息' : '办理离职' });
    await formApi.reset();
    await formApi.setValues({
      employeeId: employee.id,
      employeeName: employee.name,
      currentPostName: employee.postName,
      applyQuitTime: dayjs().startOf('day').valueOf(),
      type: HrmEmployeeQuitType.VOLUNTARY,
      reason: HrmEmployeeQuitReason.FAMILY,
    });
    if (employee.id) {
      modalApi.lock();
      try {
        const quitInfo = await getEmployeeQuitInfo(employee.id);
        if (quitInfo) {
          await formApi.setValues({ ...quitInfo, employeeId: employee.id });
        }
      } finally {
        modalApi.unlock();
      }
    }
  },
});
</script>

<template>
  <Modal class="w-[680px]">
    <Form class="mx-4" />
  </Modal>
</template>
