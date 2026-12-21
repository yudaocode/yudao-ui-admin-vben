<!-- 考勤组列表 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmAttendanceGroupRespVO } from '#/api/hrm/attendance/group';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteAttendanceGroup,
  getAttendanceGroupPage,
} from '#/api/hrm/attendance/group';
import { $t } from '#/locales';
import { formatHrmAttendanceWeeks } from '#/views/hrm/utils';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'HrmAttendanceGroup' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑考勤组 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除考勤组 */
async function handleDelete(row: HrmAttendanceGroupRespVO) {
  try {
    await confirm(`确认删除考勤组"${row.name}"吗？`);
  } catch {
    return;
  }
  await deleteAttendanceGroup(row.id!);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: { schema: useGridFormSchema() },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getAttendanceGroupPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          }),
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true, search: true },
  } as VxeTableGridOptions<HrmAttendanceGroupRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【考勤】考勤管理"
        url="https://doc.iocoder.cn/hrm/attendance/"
      />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:attendance:group:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #shifts="{ row }">
        <ElSpace wrap>
          <ElTag v-for="(shift, index) in row.shifts || []" :key="index">
            {{ formatHrmAttendanceWeeks(shift.weeks) }} {{ shift.startTime }}-{{
              shift.endTime
            }}
          </ElTag>
        </ElSpace>
      </template>
      <template #scope="{ row }">
        <div v-if="row.deptNames?.length">
          部门：{{ row.deptNames.join('、') }}
        </div>
        <div v-if="row.employeeNames?.length">
          员工：{{ row.employeeNames.join('、') }}
        </div>
        <span v-if="!row.deptNames?.length && !row.employeeNames?.length">
          -
        </span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              link: true,
              auth: ['hrm:attendance:group:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              auth: ['hrm:attendance:group:delete'],
              disabled: row.defaultStatus,
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
