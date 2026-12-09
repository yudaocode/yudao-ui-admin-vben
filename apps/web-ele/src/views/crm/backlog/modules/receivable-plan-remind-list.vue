<!-- 待回款提醒 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmReceivablePlanRespVO } from '#/api/crm/receivable/plan';

import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';

import { ElButton } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getReceivablePlanPage } from '#/api/crm/receivable/plan';
import { TableAction } from '#/components/table-action';
import { ReceivableForm } from '#/views/crm/receivable/components';
import { useGridColumns } from '#/views/crm/receivable/plan/data';

import { RECEIVABLE_REMIND_TYPE } from '../data';

const { push } = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ReceivableForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 查看回款计划详情 */
function handleDetail(row: CrmReceivablePlanRespVO) {
  push({ name: 'CrmReceivablePlanDetail', params: { id: row.id } });
}

/** 查看客户详情 */
function handleCustomerDetail(row: CrmReceivablePlanRespVO) {
  push({ name: 'CrmCustomerDetail', params: { id: row.customerId } });
}

/** 新增回款 */
function handleCreateReceivable(row: CrmReceivablePlanRespVO) {
  formModalApi.setData({ plan: row }).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        fieldName: 'remindType',
        label: '合同状态',
        component: 'Select',
        componentProps: {
          clearable: true,
          options: RECEIVABLE_REMIND_TYPE,
        },
        defaultValue: RECEIVABLE_REMIND_TYPE[0]!.value,
      },
    ],
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getReceivablePlanPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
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
  } as VxeTableGridOptions<CrmReceivablePlanRespVO>,
});
</script>

<template>
  <div>
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #customerName="{ row }">
        <ElButton type="primary" link @click="handleCustomerDetail(row)">
          {{ row.customerName }}
        </ElButton>
      </template>
      <template #period="{ row }">
        <ElButton type="primary" link @click="handleDetail(row)">
          {{ row.period }}
        </ElButton>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '创建回款',
              auth: ['crm:receivable:create'],
              disabled: !!row.receivableId,
              type: 'primary',
              link: true,
              onClick: handleCreateReceivable.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
