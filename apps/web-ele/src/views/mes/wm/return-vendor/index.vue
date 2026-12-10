<!-- 供应商退货单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmReturnVendorRespVO } from '#/api/mes/wm/return-vendor';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { MesWmReturnVendorStatusEnum } from '@vben/constants';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  cancelReturnVendor,
  deleteReturnVendor,
  exportReturnVendor,
  getReturnVendorPage,
} from '#/api/mes/wm/return-vendor';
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

/** 创建供应商退货单 */
function handleCreate() {
  formModalApi.setData({ formType: 'create' }).open();
}

/** 查看供应商退货单 */
function handleDetail(row: MesWmReturnVendorRespVO) {
  formModalApi.setData({ formType: 'detail', id: row.id }).open();
}

/** 编辑供应商退货单 */
function handleEdit(row: MesWmReturnVendorRespVO) {
  formModalApi.setData({ formType: 'update', id: row.id }).open();
}

/** 执行拣货 */
function handleStock(row: MesWmReturnVendorRespVO) {
  formModalApi.setData({ formType: 'stock', id: row.id }).open();
}

/** 完成退货 */
function handleFinish(row: MesWmReturnVendorRespVO) {
  formModalApi.setData({ formType: 'finish', id: row.id }).open();
}

/** 删除供应商退货单 */
async function handleDelete(row: MesWmReturnVendorRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.code]),
  });
  try {
    // 发起删除
    await deleteReturnVendor(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.code]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 取消供应商退货单 */
async function handleCancel(row: MesWmReturnVendorRespVO) {
  await cancelReturnVendor(row.id);
  ElMessage.success('取消成功');
  handleRefresh();
}

/** 导出供应商退货单 */
async function handleExport() {
  // 发起导出
  const data = await exportReturnVendor(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '供应商退货单.xls', source: data });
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
          return await getReturnVendorPage({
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
  } as VxeTableGridOptions<MesWmReturnVendorRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【仓库】到货通知、采购入库、采购退货"
        url="https://doc.iocoder.cn/mes/wm/purchase-in/"
      />
    </template>

    <Grid table-title="供应商退货单列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['供应商退货单']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:wm-return-vendor:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:wm-return-vendor:export'],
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
              auth: ['mes:wm-return-vendor:update'],
              ifShow: row.status === MesWmReturnVendorStatusEnum.PREPARE,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-return-vendor:delete'],
              ifShow: row.status === MesWmReturnVendorStatusEnum.PREPARE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.code]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '执行拣货',
              type: 'primary',
              link: true,
              auth: ['mes:wm-return-vendor:update'],
              ifShow: row.status === MesWmReturnVendorStatusEnum.APPROVING,
              onClick: handleStock.bind(null, row),
            },
            {
              label: '完成退货',
              type: 'primary',
              link: true,
              auth: ['mes:wm-return-vendor:update-status'],
              ifShow: row.status === MesWmReturnVendorStatusEnum.APPROVED,
              onClick: handleFinish.bind(null, row),
            },
            {
              label: '取消',
              type: 'danger',
              link: true,
              auth: ['mes:wm-return-vendor:update'],
              ifShow:
                row.status === MesWmReturnVendorStatusEnum.APPROVING ||
                row.status === MesWmReturnVendorStatusEnum.APPROVED,
              popConfirm: {
                title: '确认取消该供应商退货单？取消后不可恢复。',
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
