<!-- 销售出库单列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmProductSalesRespVO } from '#/api/mes/wm/product-sales';

import { onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { MesWmProductSalesStatusEnum } from '@vben/constants';
import { download, parseId } from '@vben/utils';

import { ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  cancelProductSales,
  deleteProductSales,
  exportProductSales,
  getProductSalesPage,
} from '#/api/mes/wm/product-sales';
import { $t } from '#/locales';

import { WmProductSalesForm as Form } from './components';
import { useGridColumns, useGridFormSchema } from './data';

const route = useRoute();
const router = useRouter();
const { hasAccessByCodes } = useAccess();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑销售出库单 */
function handleForm(id?: number) {
  formModalApi.setData({ formType: id ? 'update' : 'create', id }).open();
}

/** 查看销售出库单 */
function handleDetail(row: MesWmProductSalesRespVO) {
  formModalApi.setData({ formType: 'detail', id: row.id }).open();
}

/** 删除销售出库单 */
async function handleDelete(row: MesWmProductSalesRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.code]),
  });
  try {
    // 发起删除
    await deleteProductSales(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.code]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出销售出库单 */
async function handleExport() {
  // 发起导出
  const data = await exportProductSales(await gridApi.formApi.getValues());
  download.excel(data, '销售出库单.xls');
}

/** 执行拣货 */
function handleStock(row: MesWmProductSalesRespVO) {
  formModalApi.setData({ formType: 'stock', id: row.id }).open();
}

/** 填写运单 */
function handleShipping(row: MesWmProductSalesRespVO) {
  formModalApi.setData({ formType: 'shipping', id: row.id }).open();
}

/** 执行出库 */
function handleFinish(row: MesWmProductSalesRespVO) {
  formModalApi.setData({ formType: 'finish', id: row.id }).open();
}

/** 取消销售出库单 */
async function handleCancel(row: MesWmProductSalesRespVO) {
  await cancelProductSales(row.id);
  ElMessage.success('取消成功');
  handleRefresh();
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
        query: async ({ page }, formValues) =>
          getProductSalesPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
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
  } as VxeTableGridOptions<MesWmProductSalesRespVO>,
});

/** 从发货通知执行出库时，带入通知单打开新增；用后清除参数，避免刷新重复打开 */
function openNoticeCreate() {
  const noticeId = parseId(route.query.noticeId);
  if (!noticeId) {
    return;
  }
  router.replace({ query: {} });
  if (!hasAccessByCodes(['mes:wm-product-sales:create'])) {
    return;
  }
  formModalApi.setData({ formType: 'create', noticeId }).open();
}

watch(() => route.query.noticeId, openNoticeCreate);

onMounted(openNoticeCreate);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【仓库】发货通知、销售出库、销售退货"
        url="https://doc.iocoder.cn/mes/wm/sales-out/"
      />
    </template>

    <Grid table-title="销售出库单列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['销售出库单']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:wm-product-sales:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:wm-product-sales:export'],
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
              auth: ['mes:wm-product-sales:update'],
              ifShow: row.status === MesWmProductSalesStatusEnum.PREPARE,
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-product-sales:delete'],
              ifShow: row.status === MesWmProductSalesStatusEnum.PREPARE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.code]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '拣货',
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-sales:stock'],
              ifShow: row.status === MesWmProductSalesStatusEnum.APPROVING,
              onClick: handleStock.bind(null, row),
            },
            {
              label: '填写运单',
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-sales:shipping'],
              ifShow: row.status === MesWmProductSalesStatusEnum.SHIPPING,
              onClick: handleShipping.bind(null, row),
            },
            {
              label: '执行出库',
              type: 'primary',
              link: true,
              auth: ['mes:wm-product-sales:finish'],
              ifShow: row.status === MesWmProductSalesStatusEnum.APPROVED,
              onClick: handleFinish.bind(null, row),
            },
            {
              label: '取消',
              type: 'danger',
              link: true,
              auth: ['mes:wm-product-sales:cancel'],
              ifShow:
                row.status === MesWmProductSalesStatusEnum.CONFIRMED ||
                row.status === MesWmProductSalesStatusEnum.APPROVING ||
                row.status === MesWmProductSalesStatusEnum.SHIPPING ||
                row.status === MesWmProductSalesStatusEnum.APPROVED,
              popConfirm: {
                title: '确认取消该销售出库单？取消后不可恢复。',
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
