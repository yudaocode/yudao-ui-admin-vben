<!-- 文件列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { FileRespVO } from '#/api/infra/file';

import { ref } from 'vue';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { isEmpty, openWindow } from '@vben/utils';

import { useClipboard } from '@vueuse/core';
import { Button, Image, message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteFile, deleteFileList, getFilePage } from '#/api/infra/file';
import { FilePreviewModal } from '#/components/file-preview';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [PreviewModal, previewModalApi] = useVbenModal({
  connectedComponent: FilePreviewModal,
  destroyOnClose: true,
});

const { copy } = useClipboard({ legacy: true });
const checkedIds = ref<number[]>([]);

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 上传文件 */
function handleUpload() {
  formModalApi.setData(null).open();
}

/** 预览文件：图片与其他文件统一在 FileViewer 弹窗中预览 */
function handlePreview(row: FileRespVO) {
  previewModalApi
    .setData({
      downloadable: true,
      fileName: row.name,
      fileType: row.type,
      url: row.url,
    })
    .open();
}

/** 删除文件 */
async function handleDelete(row: FileRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name || row.path]),
    duration: 0,
  });
  try {
    // 发起删除
    await deleteFile(row.id);
    message.success(
      $t('ui.actionMessage.deleteSuccess', [row.name || row.path]),
    );
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 批量删除文件 */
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
    await deleteFileList(checkedIds.value);
    checkedIds.value = [];
    message.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 记录勾选的文件编号 */
function handleRowCheckboxChange({ records }: { records: FileRespVO[] }) {
  checkedIds.value = records.map((item) => item.id);
}

/** 复制链接到剪贴板 */
async function handleCopyUrl(row: FileRespVO) {
  if (!row.url) {
    message.error('文件 URL 为空');
    return;
  }
  try {
    await copy(row.url);
    message.success('复制成功');
  } catch {
    message.error('复制失败');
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
          getFilePage({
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
  } as VxeTableGridOptions<FileRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="文件列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '上传文件',
              type: 'primary',
              icon: ACTION_ICON.UPLOAD,
              onClick: handleUpload,
            },
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'primary',
              danger: true,
              icon: ACTION_ICON.DELETE,
              disabled: isEmpty(checkedIds),
              auth: ['infra:file:delete'],
              onClick: handleDeleteBatch,
            },
          ]"
        />
      </template>
      <template #file-content="{ row }">
        <Image
          v-if="row.type && row.type.includes('image')"
          class="cursor-pointer"
          :preview="false"
          :src="row.url"
          @click="handlePreview(row)"
        />
        <template v-else>
          <Button type="link" @click="handlePreview(row)">预览</Button>
          <Button type="link" @click="() => openWindow(row.url!)">下载</Button>
        </template>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '复制链接',
              type: 'link',
              icon: ACTION_ICON.COPY,
              onClick: handleCopyUrl.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['infra:file:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 上传弹窗 -->
    <FormModal @success="handleRefresh" />
    <!-- 预览弹窗 -->
    <PreviewModal />
  </Page>
</template>
