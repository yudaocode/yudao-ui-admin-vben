<!-- 通知公告列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { NoticeRespVO } from '#/api/system/notice';

import { ref } from 'vue';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { isEmpty } from '@vben/utils';

import { message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteNotice,
  deleteNoticeList,
  getNoticePage,
} from '#/api/system/notice';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';
import PushForm from './modules/push-form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [PushModal, pushModalApi] = useVbenModal({
  connectedComponent: PushForm,
  destroyOnClose: true,
});
const checkedIds = ref<number[]>([]);

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑公告 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除公告 */
async function handleDelete(row: NoticeRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.title]),
    duration: 0,
  });
  try {
    // 发起删除
    await deleteNotice(row.id);
    message.success($t('ui.actionMessage.deleteSuccess', [row.title]));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 批量删除公告 */
async function handleDeleteBatch() {
  try {
    await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  } catch {
    return;
  }
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deletingBatch'),
    duration: 0,
  });
  try {
    // 发起批量删除
    await deleteNoticeList(checkedIds.value);
    checkedIds.value = [];
    message.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 记录勾选的公告编号 */
function handleRowCheckboxChange({ records }: { records: NoticeRespVO[] }) {
  checkedIds.value = records.map((item) => item.id);
}

/** 推送公告：弹出推送方式选择 */
function handlePush(row: NoticeRespVO) {
  pushModalApi.setData(row).open();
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
          getNoticePage({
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
  } as VxeTableGridOptions<NoticeRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="公告列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['公告']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['system:notice:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'primary',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['system:notice:delete'],
              disabled: isEmpty(checkedIds),
              onClick: handleDeleteBatch,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['system:notice:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: '推送',
              type: 'link',
              icon: ACTION_ICON.ADD,
              auth: ['system:notice:update'],
              onClick: handlePush.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['system:notice:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.title]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
    <!-- 推送弹窗 -->
    <PushModal />
  </Page>
</template>
