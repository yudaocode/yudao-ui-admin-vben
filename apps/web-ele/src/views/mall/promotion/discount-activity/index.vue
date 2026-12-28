<!-- 限时折扣活动列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DiscountActivityRespVO } from '#/api/mall/promotion/discount/discount-activity';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  closeDiscountActivity,
  deleteDiscountActivity,
  getDiscountActivityPage,
} from '#/api/mall/promotion/discount/discount-activity';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import DiscountActivityForm from './modules/form.vue';

defineOptions({ name: 'PromotionDiscountActivity' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: DiscountActivityForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑限时折扣活动 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 关闭限时折扣活动 */
async function handleClose(row: DiscountActivityRespVO) {
  try {
    await confirm('确认关闭该限时折扣活动吗？');
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: '正在关闭中...',
  });
  try {
    await closeDiscountActivity(row.id!);
    ElMessage.success('关闭成功');
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 删除限时折扣活动 */
async function handleDelete(row: DiscountActivityRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteDiscountActivity(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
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
        query: async ({ page }, formValues) =>
          getDiscountActivityPage({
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
  } as VxeTableGridOptions<DiscountActivityRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【营销】限时折扣"
        url="https://doc.iocoder.cn/mall/promotion-discount/"
      />
    </template>

    <FormModal @success="handleRefresh" />

    <Grid table-title="限时折扣活动列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['限时折扣活动']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['promotion:discount-activity:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['promotion:discount-activity:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: '关闭',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['promotion:discount-activity:close'],
              ifShow: row.status === 0,
              onClick: handleClose.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['promotion:discount-activity:delete'],
              ifShow: row.status !== 0,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
