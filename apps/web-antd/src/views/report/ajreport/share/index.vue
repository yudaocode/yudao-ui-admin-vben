<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ReportAjShareApi } from '#/api/report/ajreport/share';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, Page } from '@vben/common-ui';
import { AJ_PERMISSION, resolveShareUrl } from '@vben/plugins/ajreport';

import { useClipboard } from '@vueuse/core';
import { message, Popover } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  delayShare,
  deleteShare,
  deleteShareList,
  getSharePage,
} from '#/api/report/ajreport/share';
import { Qrcode } from '#/components/qrcode';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';

defineOptions({ name: 'ReportAjShare' });

const router = useRouter();
const { copy } = useClipboard({ legacy: true });

/** 分享链接转完整地址：按当前部署路径补全 */
function toShareUrl(url?: string) {
  return resolveShareUrl((path) => router.resolve(path).href, url);
}

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 复制链接 */
async function handleCopyUrl(row: ReportAjShareApi.Share) {
  try {
    await copy(toShareUrl(row.url));
    message.success('已将url路径复制至剪切板！');
  } catch {
    message.error('复制失败，请手动复制');
  }
}

/** 延期 */
async function handleDelay(row: ReportAjShareApi.Share, days: number) {
  await delayShare({ id: row.id!, validDays: days });
  message.success('延期成功！');
  handleRefresh();
}

/** 删除分享 */
async function handleDelete(row: ReportAjShareApi.Share) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.code]),
    duration: 0,
  });
  try {
    await deleteShare(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.code]));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 批量删除分享 */
async function handleDeleteBatch() {
  await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deletingBatch'),
    duration: 0,
  });
  try {
    await deleteShareList(checkedIds.value);
    checkedIds.value = [];
    message.success($t('ui.actionMessage.deleteSuccess'));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

const checkedIds = ref<number[]>([]);
function handleRowCheckboxChange({
  records,
}: {
  records: ReportAjShareApi.Share[];
}) {
  checkedIds.value = records.map((item) => item.id!);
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
          // 翻页、搜索、刷新会清空表格勾选，但不触发 checkboxChange，这里同步清空，避免批量删除带上看不见的编号
          checkedIds.value = [];
          return await getSharePage({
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
  } as VxeTableGridOptions<ReportAjShareApi.Share>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="分享列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'primary',
              danger: true,
              icon: ACTION_ICON.DELETE,
              disabled: checkedIds.length === 0,
              auth: [AJ_PERMISSION.SHARE.delete],
              onClick: handleDeleteBatch,
            },
          ]"
        />
      </template>
      <template #url="{ row }">
        {{ toShareUrl(row.url) }}
      </template>
      <template #actions="{ row }">
        <div class="flex items-center justify-center">
          <TableAction
            :actions="[
              {
                label: '复制链接',
                type: 'link',
                icon: ACTION_ICON.COPY,
                onClick: handleCopyUrl.bind(null, row),
              },
            ]"
          />
          <!-- 二维码：内容同复制的链接，不含分享码；打开时才生成 -->
          <Popover trigger="click" placement="left" destroy-tooltip-on-hide>
            <template #content>
              <Qrcode :text="toShareUrl(row.url)" :width="160" />
            </template>
            <a class="text-primary px-2">二维码</a>
          </Popover>
          <TableAction
            :drop-down-actions="[
              {
                label: '延期1天',
                type: 'link',
                auth: [AJ_PERMISSION.SHARE.delay],
                onClick: handleDelay.bind(null, row, 1),
              },
              {
                label: '延期1周',
                type: 'link',
                auth: [AJ_PERMISSION.SHARE.delay],
                onClick: handleDelay.bind(null, row, 7),
              },
              {
                label: '延期1月',
                type: 'link',
                auth: [AJ_PERMISSION.SHARE.delay],
                onClick: handleDelay.bind(null, row, 30),
              },
              {
                label: $t('common.delete'),
                type: 'link',
                danger: true,
                auth: [AJ_PERMISSION.SHARE.delete],
                popConfirm: {
                  title: $t('ui.actionMessage.deleteConfirm', [row.code]),
                  confirm: handleDelete.bind(null, row),
                },
              },
            ]"
          />
        </div>
      </template>
    </Grid>
  </Page>
</template>
