<!-- 工资条发放记录列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmSalarySlipSendRecordRespVO } from '#/api/hrm/salary/slip/send-record';

import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';

import { ElButton, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteSalarySlipSendRecord,
  getSalarySlipSendRecordPage,
} from '#/api/hrm/salary/slip/send-record';
import { $t } from '#/locales';

import {
  buildSendRecordQueryParams,
  formatHrmYearMonth,
  useGridColumns,
  useGridFormSchema,
} from './data';

defineOptions({ name: 'HrmSalarySlipSendRecord' });

const router = useRouter();

/** 查看发放记录详情 */
function openDetail(id?: number) {
  if (!id) {
    return;
  }
  router.push({
    name: 'HrmSalarySlipSendRecordDetail',
    params: { id },
  });
}

/** 删除发放记录 */
async function handleDeleteRecord(id?: number) {
  if (!id) {
    return;
  }
  await deleteSalarySlipSendRecord(id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess'));
  await gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
    submitOnEnter: true,
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getSalarySlipSendRecordPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...buildSendRecordQueryParams(formValues),
          }),
      },
    },
    rowConfig: {
      isHover: true,
      keyField: 'id',
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<HrmSalarySlipSendRecordRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【薪资】月度工资、工资条"
        url="https://doc.iocoder.cn/hrm/salary/payroll/"
      />
    </template>
    <Grid table-title="工资条发放记录">
      <template #month="{ row }">
        <ElButton link type="primary" @click="openDetail(row.id)">
          {{ formatHrmYearMonth(row.year, row.month) }}
        </ElButton>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '详情',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              onClick: () => openDetail(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:salary:slip:delete'],
              popConfirm: {
                title: '删除后，本次发放的工资条将同时删除，是否继续？',
                confirm: () => handleDeleteRecord(row.id),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
