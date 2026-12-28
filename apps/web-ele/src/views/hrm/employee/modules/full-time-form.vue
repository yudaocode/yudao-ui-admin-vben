<script lang="ts" setup>
import type {
  HrmEmployeeConvertToFullTimeReqVO,
  HrmEmployeeRespVO,
} from '#/api/hrm/employee';

import { ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import {
  HRM_EMPLOYEE_NO_PROBATION_MONTHS,
  HrmEmployeeChangeReason,
} from '@vben/constants';

import dayjs from 'dayjs';
import { ElMessage } from 'element-plus';

import { convertEmployeeToFullTime } from '#/api/hrm/employee';

import { EmployeeSelect } from '../components';
import { useFullTimeFormSchema } from '../data';

defineOptions({ name: 'HrmEmployeeFullTimeForm' });

const emit = defineEmits<{
  success: [];
}>();
const disabledLeaderIds = ref<number[]>([]);
const leaderEmployeeId = ref<number>();

const [Form, formApi] = useVbenForm({
  commonConfig: { labelWidth: 'auto', componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useFullTimeFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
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
      await convertEmployeeToFullTime({
        ...values,
        newLeaderEmployeeId: leaderEmployeeId.value,
      } as HrmEmployeeConvertToFullTimeReqVO);
      ElMessage.success('转为全职办理成功');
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
    disabledLeaderIds.value = employee.id ? [employee.id] : [];
    leaderEmployeeId.value = employee.leaderEmployeeId;
    modalApi.setState({ title: '转为全职' });
    await formApi.reset();
    await formApi.setValues({
      employeeId: employee.id,
      employeeName: employee.name,
      currentPostName: employee.postName,
      reason: HrmEmployeeChangeReason.ORGANIZATION_ADJUSTMENT,
      probation: HRM_EMPLOYEE_NO_PROBATION_MONTHS,
      newDeptId: employee.deptId,
      newPostName: employee.postName,
      newPostLevel: employee.postLevel,
      newWorkAddress: employee.workAddress,
      effectTime: dayjs().startOf('day').valueOf(),
    });
  },
});
</script>

<template>
  <Modal class="w-[760px]">
    <Form class="mx-4">
      <template #newLeaderEmployeeId>
        <EmployeeSelect
          v-model="leaderEmployeeId"
          :disabled-ids="disabledLeaderIds"
          placeholder="未调整则保持当前直属上级"
        />
      </template>
    </Form>
  </Modal>
</template>
