<!-- 分享列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AjShareRespVO } from '#/api/report/ajreport/share';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, Page } from '@vben/common-ui';
import { AJ_PERMISSION, resolveShareUrl } from '@vben/plugins/ajreport';

import { useClipboard } from '@vueuse/core';
import { ElLoading, ElMessage, ElPopover } from 'element-plus';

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

const checkedIds = ref<number[]>([]);

/** 分享链接转完整地址：按当前部署路径补全 */
function toShareUrl(url?: string) {
  return resolveShareUrl((path) => router.resolve(path).href, url);
}

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 复制链接 */
async function handleCopyUrl(row: AjShareRespVO) {
  try {
    await copy(toShareUrl(row.url));
    ElMessage.success('已将url路径复制至剪切板！');
  } catch {
    ElMessage.error('复制失败，请手动复制');
  }
}

/** 延期分享 */
async function handleDelay(row: AjShareRespVO, days: number) {
  await delayShare({ id: row.id!, validDays: days });
  ElMessage.success('延期成功！');
  handleRefresh();
}

/** 删除分享 */
async function handleDelete(row: AjShareRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.code]),
  });
  try {
    await deleteShare(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.code]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 批量删除分享 */
async function handleDeleteBatch() {
  try {
    await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deletingBatch'),
  });
  try {
    await deleteShareList(checkedIds.value);
    checkedIds.value = [];
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 记录勾选的分享编号 */
function handleRowCheckboxChange({ records }: { records: AjShareRespVO[] }) {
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
  } as VxeTableGridOptions<AjShareRespVO>,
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
              type: 'danger',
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
                type: 'primary',
                link: true,
                icon: ACTION_ICON.COPY,
                onClick: handleCopyUrl.bind(null, row),
              },
            ]"
          />
          <!-- 二维码：内容同复制的链接，不含分享码；打开时才生成 -->
          <ElPopover
            trigger="click"
            placement="left"
            :width="192"
            :persistent="false"
          >
            <template #reference>
              <a class="text-primary cursor-pointer px-2">二维码</a>
            </template>
            <Qrcode :text="toShareUrl(row.url)" :width="160" />
          </ElPopover>
          <TableAction
            :drop-down-actions="[
              {
                label: '延期1天',
                type: 'primary',
                link: true,
                auth: [AJ_PERMISSION.SHARE.delay],
                onClick: handleDelay.bind(null, row, 1),
              },
              {
                label: '延期1周',
                type: 'primary',
                link: true,
                auth: [AJ_PERMISSION.SHARE.delay],
                onClick: handleDelay.bind(null, row, 7),
              },
              {
                label: '延期1月',
                type: 'primary',
                link: true,
                auth: [AJ_PERMISSION.SHARE.delay],
                onClick: handleDelay.bind(null, row, 30),
              },
              {
                label: $t('common.delete'),
                type: 'danger',
                link: true,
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
