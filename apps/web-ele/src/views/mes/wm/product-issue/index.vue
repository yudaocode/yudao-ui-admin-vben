<!-- 领料出库单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmProductIssueRespVO } from '#/api/mes/wm/product-issue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { MesWmProductIssueStatusEnum } from '@vben/constants';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  cancelProductIssue,
  deleteProductIssue,
  exportProductIssue,
  getProductIssuePage,
  submitProductIssue,
} from '#/api/mes/wm/product-issue';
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

/** 新增领料出库单 */
function handleCreate() {
  formModalApi.setData({ formType: 'create' }).open();
}

/** 查看领料出库单 */
function handleDetail(row: MesWmProductIssueRespVO) {
  formModalApi.setData({ formType: 'detail', id: row.id }).open();
}

/** 编辑领料出库单 */
function handleEdit(row: MesWmProductIssueRespVO) {
  formModalApi.setData({ formType: 'update', id: row.id }).open();
}

/** 执行拣货 */
function handleStock(row: MesWmProductIssueRespVO) {
  formModalApi.setData({ formType: 'stock', id: row.id }).open();
}

/** 完成领料出库 */
function handleFinish(row: MesWmProductIssueRespVO) {
  formModalApi.setData({ formType: 'finish', id: row.id }).open();
}

/** 提交领料出库单 */
async function handleSubmit(row: MesWmProductIssueRespVO) {
  await submitProductIssue(row.id);
  ElMessage.success('提交成功');
  handleRefresh();
}

/** 删除领料出库单 */
async function handleDelete(row: MesWmProductIssueRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.code]),
  });
  try {
    // 发起删除
    await deleteProductIssue(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.code]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 取消领料出库单 */
async function handleCancel(row: MesWmProductIssueRespVO) {
  await cancelProductIssue(row.id);
  ElMessage.success('取消成功');
  handleRefresh();
}

/** 导出领料出库单 */
async function handleExport() {
  // 发起导出
  const data = await exportProductIssue(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '领料出库单.xls', source: data });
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
          return await getProductIssuePage({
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
  } as VxeTableGridOptions<MesWmProductIssueRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【仓库】生产领料、生产退料、物料消耗"
        url="https://doc.iocoder.cn/mes/wm/issue-return/"
      />
    </template>

    <Grid table-title="领料出库单列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['领料出库单']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:wm-product-issue:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:wm-product-issue:export'],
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
              auth: ['mes:wm-product-issue:update'],
              ifShow: row.status === MesWmProductIssueStatusEnum.PREPARE,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.submit'),
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-issue:update'],
              ifShow: row.status === MesWmProductIssueStatusEnum.PREPARE,
              popConfirm: {
                title: '确认提交该领料出库单？提交后将不能修改。',
                confirm: handleSubmit.bind(null, row),
              },
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-product-issue:delete'],
              ifShow: row.status === MesWmProductIssueStatusEnum.PREPARE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.code]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '执行拣货',
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-issue:update'],
              ifShow: row.status === MesWmProductIssueStatusEnum.APPROVING,
              onClick: handleStock.bind(null, row),
            },
            {
              label: '完成',
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-issue:finish'],
              ifShow: row.status === MesWmProductIssueStatusEnum.APPROVED,
              onClick: handleFinish.bind(null, row),
            },
            {
              label: '取消',
              type: 'danger',
              link: true,
              auth: ['mes:wm-product-issue:update'],
              ifShow:
                row.status === MesWmProductIssueStatusEnum.APPROVING ||
                row.status === MesWmProductIssueStatusEnum.APPROVED,
              popConfirm: {
                title: '确认取消该领料出库单？取消后不可恢复。',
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
