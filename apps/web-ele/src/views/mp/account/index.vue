<!-- 公众号账号列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MpAccountRespVO } from '#/api/mp/account';

import { confirm, Page, useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  clearAccountQuota,
  deleteAccount,
  generateAccountQrCode,
  getAccountPage,
} from '#/api/mp/account';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑公众号账号 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除公众号账号 */
async function handleDelete(row: MpAccountRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteAccount(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 生成公众号二维码 */
async function handleGenerateQrCode(row: MpAccountRespVO) {
  try {
    await confirm('是否确认生成公众号二维码？');
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: '正在生成二维码中...',
  });
  try {
    await generateAccountQrCode(row.id);
    ElMessage.success($t('ui.actionMessage.operationSuccess'));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 清空公众号 API 配额 */
async function handleCleanQuota(row: MpAccountRespVO) {
  const loadingInstance = ElLoading.service({
    text: '正在清空 API 配额',
  });
  try {
    await clearAccountQuota(row.id);
    ElMessage.success($t('ui.actionMessage.operationSuccess'));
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
          return await getAccountPage({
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
  } as VxeTableGridOptions<MpAccountRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />
    <Grid table-title="公众号账号列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['公众号账号']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mp:account:create'],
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
              auth: ['mp:account:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mp:account:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
          :drop-down-actions="[
            {
              label: '生成二维码',
              type: 'primary',
              link: true,
              icon: 'qrcode',
              auth: ['mp:account:qr-code'],
              onClick: handleGenerateQrCode.bind(null, row),
            },
            {
              label: '清空 API 配额',
              type: 'danger',
              link: true,
              icon: 'clear',
              auth: ['mp:account:clear-quota'],
              popConfirm: {
                title: '你确认要清空 API 配额？',
                confirm: handleCleanQuota.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
