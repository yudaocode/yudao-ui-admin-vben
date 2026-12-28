<script lang="ts" setup>
import type {
  HrmEmployeeRegularReqVO,
  HrmEmployeeRespVO,
} from '#/api/hrm/employee';

import { ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import { HrmEmployeeChangeReason } from '@vben/constants';

import dayjs from 'dayjs';
import { ElMessage } from 'element-plus';

import { regularEmployee } from '#/api/hrm/employee';

import { EmployeeSelect } from '../components';
import { useRegularFormSchema } from '../data';

defineOptions({ name: 'HrmEmployeeRegularForm' });

const emit = defineEmits<{
  success: [];
}>();
const disabledLeaderIds = ref<number[]>([]);
const leaderEmployeeId = ref<number>();

const [Form, formApi] = useVbenForm({
  commonConfig: { labelWidth: 'auto', componentProps: { class: 'w-full' } },
  layout: 'horizontal',
  schema: useRegularFormSchema(),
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
      await regularEmployee({
        ...values,
        newLeaderEmployeeId: leaderEmployeeId.value,
      } as HrmEmployeeRegularReqVO);
      ElMessage.success('转正办理成功');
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
    modalApi.setState({ title: '办理转正' });
    await formApi.reset();
    await formApi.setValues({
      employeeId: employee.id,
      employeeName: employee.name,
      currentPostName: employee.postName,
      reason: HrmEmployeeChangeReason.ORGANIZATION_ADJUSTMENT,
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
          placeholder="请选择直属上级"
        />
      </template>
    </Form>
  </Modal>
</template>
