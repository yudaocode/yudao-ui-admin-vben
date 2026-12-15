<!-- 库存盘点单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ErpStockCheckRespVO } from '#/api/erp/stock/check';

import { ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { ErpAuditStatusEnum } from '@vben/constants';
import { downloadFileFromBlobPart, isEmpty } from '@vben/utils';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteStockCheck,
  exportStockCheck,
  getStockCheckPage,
  updateStockCheckStatus,
} from '#/api/erp/stock/check';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'ErpStockCheck' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const checkedIds = ref<number[]>([]);

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑库存盘点单 */
function handleForm(id?: number) {
  formModalApi.setData({ formType: id ? 'edit' : 'create', id }).open();
}

/** 查看库存盘点单详情 */
function handleDetail(id: number) {
  formModalApi.setData({ formType: 'detail', id }).open();
}

/** 删除库存盘点单 */
async function handleDelete(ids: number[]) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting'),
  });
  try {
    // 发起删除
    await deleteStockCheck(ids);
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 记录勾选的库存盘点单编号 */
function handleRowCheckboxChange({
  records,
}: {
  records: ErpStockCheckRespVO[];
}) {
  checkedIds.value = records.map((item) => item.id);
}

/** 导出库存盘点单 */
async function handleExport() {
  const data = await exportStockCheck(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '库存盘点单.xls', source: data });
}

/** 审批或反审批库存盘点单 */
async function handleUpdateStatus(row: ErpStockCheckRespVO, status: number) {
  const loadingInstance = ElLoading.service({
    text: `${status === ErpAuditStatusEnum.AUDITED ? '审批' : '反审批'}中...`,
  });
  try {
    await updateStockCheckStatus(row.id, status);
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
          return await getStockCheckPage({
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
  } as VxeTableGridOptions<ErpStockCheckRespVO>,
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
        title="【库存】库存调拨、库存盘点"
        url="https://doc.iocoder.cn/erp/stock-move-check/"
      />
    </template>

    <Grid table-title="库存盘点单列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['库存盘点单']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['erp:stock-check:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['erp:stock-check:export'],
              onClick: handleExport,
            },
            {
              label: '批量删除',
              type: 'danger',
              disabled: isEmpty(checkedIds),
              icon: ACTION_ICON.DELETE,
              auth: ['erp:stock-check:delete'],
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
              auth: ['erp:stock-check:query'],
              onClick: () => handleDetail(row.id),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['erp:stock-check:update'],
              ifShow: () => row.status !== ErpAuditStatusEnum.AUDITED,
              onClick: () => handleForm(row.id),
            },
            {
              label:
                row.status === ErpAuditStatusEnum.UNAUDITED ? '审批' : '反审批',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.AUDIT,
              auth: ['erp:stock-check:update-status'],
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
              auth: ['erp:stock-check:delete'],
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
