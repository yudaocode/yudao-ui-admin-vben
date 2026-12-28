<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmAttendanceClockRespVO } from '#/api/hrm/attendance/clock';

import { ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { HrmAttendanceClockSource } from '@vben/constants';
import { download } from '@vben/utils';

import { message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteAttendanceClock,
  deleteAttendanceClockList,
  exportAttendanceClock,
  getAttendanceClockPage,
} from '#/api/hrm/attendance/clock';
import { $t } from '#/locales';

import {
  buildRecordQueryParams,
  useRecordGridColumns,
  useRecordGridFormSchema,
} from '../data';
import Form from './form.vue';

defineOptions({ name: 'HrmAttendanceClockRecordList' });

const checkedIds = ref<number[]>([]);
const exportLoading = ref(false);
const batchDeleteLoading = ref(false);

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 是否为手动补卡记录 */
function isManualClock(row: HrmAttendanceClockRespVO) {
  return row.sourceType === HrmAttendanceClockSource.MANUAL;
}

/** 刷新列表 */
function handleRefresh() {
  checkedIds.value = [];
  gridApi.grid.clearCheckboxRow();
  gridApi.grid.clearCheckboxReserve();
  gridApi.query();
}

/** 新增或编辑打卡记录 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除打卡记录 */
async function handleDelete(id?: number) {
  if (!id) {
    return;
  }
  await deleteAttendanceClock(id);
  message.success($t('ui.actionMessage.deleteSuccess'));
  handleRefresh();
}

/** 批量删除打卡记录 */
async function handleDeleteBatch() {
  if (checkedIds.value.length === 0) {
    return;
  }
  batchDeleteLoading.value = true;
  try {
    await deleteAttendanceClockList(checkedIds.value);
    message.success($t('ui.actionMessage.deleteSuccess'));
    handleRefresh();
  } finally {
    batchDeleteLoading.value = false;
  }
}

/** 导出打卡记录 */
async function handleExport() {
  try {
    await confirm({
      content: '确认导出当前筛选条件下的打卡记录吗？',
      title: '导出确认',
    });
  } catch {
    return;
  }
  exportLoading.value = true;
  try {
    const formValues = await gridApi.formApi.getValues();
    const data = await exportAttendanceClock(
      buildRecordQueryParams(formValues),
    );
    download.excel(data, '打卡记录.xls');
  } finally {
    exportLoading.value = false;
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useRecordGridFormSchema(),
  },
  gridEvents: {
    checkboxAll: ({ records }: { records: HrmAttendanceClockRespVO[] }) => {
      checkedIds.value = [
        ...gridApi.grid.getCheckboxReserveRecords(),
        ...records,
      ]
        .filter((row: HrmAttendanceClockRespVO) => isManualClock(row))
        .map((row: HrmAttendanceClockRespVO) => row.id!)
        .filter(Boolean);
    },
    checkboxChange: ({ records }: { records: HrmAttendanceClockRespVO[] }) => {
      checkedIds.value = [
        ...gridApi.grid.getCheckboxReserveRecords(),
        ...records,
      ]
        .filter((row: HrmAttendanceClockRespVO) => isManualClock(row))
        .map((row: HrmAttendanceClockRespVO) => row.id!)
        .filter(Boolean);
    },
  },
  gridOptions: {
    checkboxConfig: {
      checkMethod: ({ row }: { row: HrmAttendanceClockRespVO }) =>
        isManualClock(row),
      highlight: true,
      reserve: true,
    },
    columns: useRecordGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getAttendanceClockPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...buildRecordQueryParams(formValues),
          }),
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<HrmAttendanceClockRespVO>,
});
</script>

<template>
  <div class="h-full pt-2">
    <FormModal @success="handleRefresh" />

    <Grid class="h-full" table-title="打卡明细">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:attendance:clock:create'],
              onClick: () => handleForm(),
            },
            {
              label: '批量删除',
              type: 'primary',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:attendance:clock:delete'],
              disabled: checkedIds.length === 0,
              loading: batchDeleteLoading,
              popConfirm: {
                title: `确定删除选中的 ${checkedIds.length} 条打卡记录吗？删除后会立即影响日/月考勤统计。`,
                confirm: handleDeleteBatch,
              },
            },
            {
              label: '导出',
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['hrm:attendance:clock:export'],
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
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:attendance:clock:update'],
              disabled: !isManualClock(row),
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:attendance:clock:delete'],
              disabled: !isManualClock(row),
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm'),
                confirm: () => handleDelete(row.id),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
