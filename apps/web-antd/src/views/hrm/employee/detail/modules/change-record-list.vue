<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmEmployeeRespVO } from '#/api/hrm/employee';
import type { HrmEmployeeChangeRecordRespVO } from '#/api/hrm/employee/change-record';

import { useVbenModal } from '@vben/common-ui';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getEmployeeChangeRecordList } from '#/api/hrm/employee/change-record';

import PositionChangeForm from '../../modules/position-change-form.vue';
import { useEmployeeChangeRecordGridColumns } from '../data';

const props = defineProps<{
  employee: HrmEmployeeRespVO;
  employeeId: number;
}>();
const emit = defineEmits<{
  success: [];
}>();

/** 异动记录「新增」仅办理调岗 */
const [PositionChangeModal, positionChangeModalApi] = useVbenModal({
  connectedComponent: PositionChangeForm,
  destroyOnClose: true,
});

/** 打开调岗表单弹窗 */
function handleForm() {
  positionChangeModalApi
    .setData({ employee: props.employee, mode: 'transfer' })
    .open();
}

/** 调岗成功后刷新 */
async function handleSuccess() {
  await gridApi.query();
  emit('success');
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useEmployeeChangeRecordGridColumns(),
    minHeight: 220,
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: () => getEmployeeChangeRecordList(props.employeeId),
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true },
  } as VxeTableGridOptions<HrmEmployeeChangeRecordRespVO>,
});

defineExpose({ refresh: () => gridApi.query() });
</script>

<template>
  <div class="w-full">
    <Grid table-title="异动记录">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:employee:update'],
              onClick: handleForm,
            },
          ]"
        />
      </template>
    </Grid>
    <PositionChangeModal @success="handleSuccess" />
  </div>
</template>
