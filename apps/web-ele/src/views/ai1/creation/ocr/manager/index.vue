<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiOcrApi } from '#/api/ai1/creation/ocr';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { AiOcrStatusEnum } from '@vben/constants';

import { ElLoading, ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteOcr, getOcrPage } from '#/api/ai1/creation/ocr';
import { $t } from '#/locales';

import { getOcrStatusLabel, useGridColumns, useGridFormSchema } from './data';
import Detail from './modules/detail.vue';

/** AI 文字识别：识别记录管理 */
defineOptions({ name: 'AiOcrManager' });

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: Detail,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 查看详情 */
function handleDetail(row: AiOcrApi.Ocr) {
  detailModalApi.setData({ id: row.id }).open();
}

/** 删除识别记录 */
async function handleDelete(row: AiOcrApi.Ocr) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.fileName]),
  });
  try {
    await deleteOcr(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.fileName]));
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
        query: async ({ page }, formValues) => {
          return await getOcrPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    cellConfig: {
      height: 56, // 图片列为 40px 缩略图，默认行高会裁切
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<AiOcrApi.Ocr>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 图片识别" url="https://doc.iocoder.cn/ai/ocr/" />
    </template>
    <DetailModal />
    <Grid table-title="图片识别管理列表">
      <template #status="{ row }">
        <ElTag
          :type="row.status === AiOcrStatusEnum.SUCCESS ? 'success' : 'danger'"
        >
          {{ getOcrStatusLabel(row.status) }}
        </ElTag>
      </template>
      <template #errorMessage="{ row }">
        <span
          v-if="row.status === AiOcrStatusEnum.FAIL"
          class="text-[var(--el-color-danger)]"
        >
          {{ row.errorMessage || '-' }}
        </span>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['ai1:ocr:query'],
              onClick: handleDetail.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:ocr:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.fileName]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
