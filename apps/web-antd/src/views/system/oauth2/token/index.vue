<!-- 访问令牌列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { OAuth2AccessTokenRespVO } from '#/api/system/oauth2/token';

import { ref } from 'vue';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { isEmpty } from '@vben/utils';

import { message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteOAuth2Token,
  deleteOAuth2TokenList,
  getOAuth2TokenPage,
} from '#/api/system/oauth2/token';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';

const checkedIds = ref<string[]>([]);

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 删除访问令牌 */
async function handleDelete(row: OAuth2AccessTokenRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', ['令牌']),
    duration: 0,
  });
  try {
    // 发起删除
    await deleteOAuth2Token(row.accessToken);
    message.success($t('ui.actionMessage.deleteSuccess', ['令牌']));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 批量删除访问令牌 */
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
    await deleteOAuth2TokenList(checkedIds.value);
    checkedIds.value = [];
    message.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 记录勾选的访问令牌 */
function handleRowCheckboxChange({
  records,
}: {
  records: OAuth2AccessTokenRespVO[];
}) {
  checkedIds.value = records.map((item) => item.accessToken);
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
          getOAuth2TokenPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          }),
      },
    },
    rowConfig: {
      keyField: 'accessToken',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<OAuth2AccessTokenRespVO>,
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
        title="OAuth 2.0（SSO 单点登录）"
        url="https://doc.iocoder.cn/oauth2/"
      />
    </template>

    <Grid table-title="令牌列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'primary',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['system:oauth2-token:delete'],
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
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['system:oauth2-token:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', ['令牌']),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
