<!-- 请假记录 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmAttendanceLeaveRespVO } from '#/api/hrm/attendance/leave';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { buildSortingField } from '@vben/request';
import { download } from '@vben/utils';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  exportAttendanceLeave,
  getAttendanceLeavePage,
} from '#/api/hrm/attendance/leave';

import {
  buildLeaveQueryParams,
  useGridColumns,
  useGridFormSchema,
} from './data';

defineOptions({ name: 'HrmAttendanceLeave' });

const router = useRouter();
const exportLoading = ref(false);

/** 查看审批详情 */
function handleProcessDetail(processInstanceId?: string) {
  if (!processInstanceId) {
    return;
  }
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: processInstanceId },
  });
}

/** 导出请假记录 */
async function handleExport() {
  try {
    await confirm({
      content: '确认导出当前筛选条件下的请假记录吗？',
      title: '导出确认',
    });
  } catch {
    return;
  }
  exportLoading.value = true;
  try {
    const formValues = await gridApi.formApi.getValues();
    const data = await exportAttendanceLeave({
      ...buildLeaveQueryParams(formValues),
      ...buildSortingField(gridApi.grid.getSortColumns()),
    });
    download.excel(data, '请假记录.xls');
  } finally {
    exportLoading.value = false;
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
    handleValuesChange(_values, fieldsChanged) {
      if (fieldsChanged.includes('month')) {
        gridApi.formApi.submit();
      }
    },
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page, sorts }, formValues) =>
          getAttendanceLeavePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...buildLeaveQueryParams(formValues),
            ...buildSortingField(sorts),
          }),
      },
      sort: true,
    },
    sortConfig: {
      remote: true,
      multiple: false,
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<HrmAttendanceLeaveRespVO>,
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
    <Grid table-title="请假记录">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '导出',
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['hrm:attendance:leave:export'],
              loading: exportLoading,
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '审批进度',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              ifShow: !!row.processInstanceId,
              onClick: handleProcessDetail.bind(null, row.processInstanceId),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
