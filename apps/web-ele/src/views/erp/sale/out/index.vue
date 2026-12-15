<!-- 销售出库列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ErpSaleOutRespVO } from '#/api/erp/sale/out';

import { ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { ErpAuditStatusEnum } from '@vben/constants';
import { downloadFileFromBlobPart, isEmpty } from '@vben/utils';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteSaleOut,
  exportSaleOut,
  getSaleOutPage,
  updateSaleOutStatus,
} from '#/api/erp/sale/out';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'ErpSaleOut' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const checkedIds = ref<number[]>([]);

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑销售出库 */
function handleForm(id?: number) {
  formModalApi.setData({ formType: id ? 'edit' : 'create', id }).open();
}

/** 查看销售出库详情 */
function handleDetail(id: number) {
  formModalApi.setData({ formType: 'detail', id }).open();
}

/** 删除销售出库 */
async function handleDelete(ids: number[]) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting'),
  });
  try {
    // 发起删除
    await deleteSaleOut(ids);
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 记录勾选的销售出库编号 */
function handleRowCheckboxChange({ records }: { records: ErpSaleOutRespVO[] }) {
  checkedIds.value = records.map((item) => item.id);
}

/** 导出销售出库 */
async function handleExport() {
  const data = await exportSaleOut(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '销售出库.xls', source: data });
}

/** 审批或反审批销售出库 */
async function handleUpdateStatus(row: ErpSaleOutRespVO, status: number) {
  const loadingInstance = ElLoading.service({
    text: `${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}中...`,
  });
  try {
    await updateSaleOutStatus(row.id, status);
    ElMessage.success(
      `${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}成功`,
    );
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getSaleOutPage({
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
  } as VxeTableGridOptions<ErpSaleOutRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【销售】销售订单、出库、退货"
        url="https://doc.iocoder.cn/erp/sale/"
      />
    </template>

    <Grid table-title="销售出库列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['销售出库']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['erp:sale-out:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['erp:sale-out:export'],
              onClick: handleExport,
            },
            {
              label: '批量删除',
              type: 'danger',
              disabled: isEmpty(checkedIds),
              icon: ACTION_ICON.DELETE,
              auth: ['erp:sale-out:delete'],
              popConfirm: {
                title: `是否删除所选中数据？`,
                confirm: handleDelete.bind(null, checkedIds),
              },
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['erp:sale-out:query'],
              onClick: () => handleDetail(row.id),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['erp:sale-out:update'],
              ifShow: () => row.status !== ErpAuditStatusEnum.AUDITED,
              onClick: () => handleForm(row.id),
            },
            {
              label:
                row.status === ErpAuditStatusEnum.UNAUDITED ? '审批' : '反审批',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.AUDIT,
              auth: ['erp:sale-out:update-status'],
              popConfirm: {
                title: `确认${row.status === ErpAuditStatusEnum.UNAUDITED ? '审批' : '反审批'}${row.no}吗？`,
                confirm: handleUpdateStatus.bind(
                  null,
                  row,
                  row.status === ErpAuditStatusEnum.UNAUDITED
                    ? ErpAuditStatusEnum.AUDITED
                    : ErpAuditStatusEnum.UNAUDITED,
                ),
              },
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['erp:sale-out:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.no]),
                confirm: handleDelete.bind(null, [row.id]),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Page>
</template>
