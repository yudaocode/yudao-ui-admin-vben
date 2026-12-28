<!-- 待审核合同 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmContractRespVO } from '#/api/crm/contract';

import { useRouter } from 'vue-router';

import { ElButton } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getContractPage } from '#/api/crm/contract';
import { useGridColumns } from '#/views/crm/contract/data';

import { AUDIT_STATUS } from '../data';

const { push } = useRouter();

/** 查看审批 */
function handleProcessDetail(row: CrmContractRespVO) {
  push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId },
  });
}

/** 查看合同详情 */
function handleContractDetail(row: CrmContractRespVO) {
  push({ name: 'CrmContractDetail', params: { id: row.id } });
}

/** 查看客户详情 */
function handleCustomerDetail(row: CrmContractRespVO) {
  push({ name: 'CrmCustomerDetail', params: { id: row.customerId } });
}

/** 查看联系人详情 */
function handleContactDetail(row: CrmContractRespVO) {
  push({ name: 'CrmContactDetail', params: { id: row.signContactId } });
}

/** 查看商机详情 */
function handleBusinessDetail(row: CrmContractRespVO) {
  push({ name: 'CrmBusinessDetail', params: { id: row.businessId } });
}

const [Grid] = useVbenVxeGrid({
  formOptions: {
    schema: [
      {
        fieldName: 'auditStatus',
        label: '合同状态',
        component: 'Select',
        componentProps: {
          clearable: true,
          options: AUDIT_STATUS,
        },
        defaultValue: AUDIT_STATUS[0]!.value,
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
          return await getContractPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            sceneType: 1, // 我负责的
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
  } as VxeTableGridOptions<CrmContractRespVO>,
});
</script>

<template>
  <Grid>
    <template #name="{ row }">
      <ElButton type="primary" link @click="handleContractDetail(row)">
        {{ row.name }}
      </ElButton>
    </template>
    <template #customerName="{ row }">
      <ElButton type="primary" link @click="handleCustomerDetail(row)">
        {{ row.customerName }}
      </ElButton>
    </template>
    <template #businessName="{ row }">
      <ElButton type="primary" link @click="handleBusinessDetail(row)">
        {{ row.businessName }}
      </ElButton>
    </template>
    <template #contactName="{ row }">
      <ElButton type="primary" link @click="handleContactDetail(row)">
        {{ row.signContactName }}
      </ElButton>
    </template>
    <template #actions="{ row }">
      <TableAction
        :actions="[
          {
            label: '查看审批',
            type: 'primary',
            link: true,
            icon: ACTION_ICON.VIEW,
            onClick: handleProcessDetail.bind(null, row),
          },
        ]"
      />
    </template>
  </Grid>
</template>
