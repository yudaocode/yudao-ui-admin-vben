<!-- 产品入库单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmProductReceiptRespVO } from '#/api/mes/wm/product-receipt';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { MesWmProductReceiptStatusEnum } from '@vben/constants';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  cancelProductReceipt,
  deleteProductReceipt,
  exportProductReceipt,
  getProductReceiptPage,
} from '#/api/mes/wm/product-receipt';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增产品入库单 */
function handleCreate() {
  formModalApi.setData({ formType: 'create' }).open();
}

/** 查看产品入库单 */
function handleDetail(row: MesWmProductReceiptRespVO) {
  formModalApi.setData({ formType: 'detail', id: row.id }).open();
}

/** 编辑产品入库单 */
function handleEdit(row: MesWmProductReceiptRespVO) {
  formModalApi.setData({ formType: 'update', id: row.id }).open();
}

/** 执行上架 */
function handleStock(row: MesWmProductReceiptRespVO) {
  formModalApi.setData({ formType: 'stock', id: row.id }).open();
}

/** 执行入库 */
function handleFinish(row: MesWmProductReceiptRespVO) {
  formModalApi.setData({ formType: 'finish', id: row.id }).open();
}

/** 删除产品入库单 */
async function handleDelete(row: MesWmProductReceiptRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.code]),
  });
  try {
    // 发起删除
    await deleteProductReceipt(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.code]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 取消产品入库单 */
async function handleCancel(row: MesWmProductReceiptRespVO) {
  await cancelProductReceipt(row.id);
  ElMessage.success('取消成功');
  handleRefresh();
}

/** 导出产品入库单 */
async function handleExport() {
  // 发起导出
  const data = await exportProductReceipt(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '产品入库单.xls', source: data });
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
          return await getProductReceiptPage({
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
  } as VxeTableGridOptions<MesWmProductReceiptRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【仓库】产品产出、产品入库"
        url="https://doc.iocoder.cn/mes/wm/product-in/"
      />
    </template>

    <Grid table-title="产品入库单列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['产品入库单']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:wm-product-receipt:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:wm-product-receipt:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #code="{ row }">
        <ElButton link type="primary" @click="handleDetail(row)">
          {{ row.code }}
        </ElButton>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['mes:wm-product-receipt:update'],
              ifShow: row.status === MesWmProductReceiptStatusEnum.PREPARE,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-product-receipt:delete'],
              ifShow: row.status === MesWmProductReceiptStatusEnum.PREPARE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.code]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '执行上架',
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-receipt:update'],
              ifShow: row.status === MesWmProductReceiptStatusEnum.APPROVING,
              onClick: handleStock.bind(null, row),
            },
            {
              label: '执行入库',
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-receipt:finish'],
              ifShow: row.status === MesWmProductReceiptStatusEnum.APPROVED,
              onClick: handleFinish.bind(null, row),
            },
            {
              label: '取消',
              type: 'danger',
              link: true,
              auth: ['mes:wm-product-receipt:update'],
              ifShow:
                row.status === MesWmProductReceiptStatusEnum.APPROVING ||
                row.status === MesWmProductReceiptStatusEnum.APPROVED,
              popConfirm: {
                title: '确认取消该产品入库单？取消后不可恢复。',
                confirm: handleCancel.bind(null, row),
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
