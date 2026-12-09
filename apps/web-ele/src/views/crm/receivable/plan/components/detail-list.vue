<!-- 回款计划列表：用于【客户】【合同】详情中，展示它们关联的回款计划列表 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  CrmReceivablePlanPageReqVO,
  CrmReceivablePlanRespVO,
} from '#/api/crm/receivable/plan';

import { useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteReceivablePlan,
  getReceivablePlanPageByCustomer,
} from '#/api/crm/receivable/plan';
import { $t } from '#/locales';
import { ReceivableForm } from '#/views/crm/receivable/components';

import { useDetailListColumns } from './data';
import Form from './form.vue';

const props = defineProps<{
  contractId?: number; // 合同编号
  customerId?: number; // 客户编号
}>();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [ReceivableFormModal, receivableFormModalApi] = useVbenModal({
  connectedComponent: ReceivableForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增回款计划 */
function handleCreate() {
  formModalApi
    .setData({
      contractId: props.contractId,
      customerId: props.customerId,
    })
    .open();
}

/** 编辑回款计划 */
function handleEdit(row: CrmReceivablePlanRespVO) {
  formModalApi.setData(row).open();
}

/** 删除回款计划 */
async function handleDelete(row: CrmReceivablePlanRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [`第${row.period}期`]),
  });
  try {
    // 发起删除
    await deleteReceivablePlan(row.id);
    ElMessage.success(
      $t('ui.actionMessage.deleteSuccess', [`第${row.period}期`]),
    );
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 基于回款计划新增回款 */
function handleCreateReceivable(row: CrmReceivablePlanRespVO) {
  receivableFormModalApi.setData({ plan: row }).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useDetailListColumns(),
    height: 500,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          const queryParams: CrmReceivablePlanPageReqVO = {
            pageNo: page.currentPage,
            pageSize: page.pageSize,
          };
          if (props.customerId && !props.contractId) {
            queryParams.customerId = props.customerId;
          } else if (props.customerId && props.contractId) {
            // 如果是合同的话客户编号也需要带上因为权限基于客户
            queryParams.customerId = props.customerId;
            queryParams.contractId = props.contractId;
          }
          return await getReceivablePlanPageByCustomer(queryParams);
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
    <ReceivableFormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['回款计划']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['crm:receivable-plan:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '创建回款',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.ADD,
              auth: ['crm:receivable:create'],
              disabled: !!row.receivableId,
              onClick: handleCreateReceivable.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['crm:receivable-plan:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['crm:receivable-plan:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [
                  `第${row.period}期`,
                ]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
