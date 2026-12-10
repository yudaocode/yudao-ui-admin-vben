<!-- 思维导图管理列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiMindMapRespVO } from '#/api/ai1/creation/mindmap';

import { onMounted, ref } from 'vue';

import { DocAlert, Page, useVbenDrawer } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteMindMap, getMindMapPage } from '#/api/ai1/creation/mindmap';
import { $t } from '#/locales';

import { MindMapRight } from '../components';
import {
  refreshGridRelatedData,
  useGridColumns,
  useGridFormSchema,
} from './data';

defineOptions({ name: 'AiMindMapManager' });

const [Drawer, drawerApi] = useVbenDrawer({
  header: false,
  footer: false,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 删除思维导图记录 */
async function handleDelete(row: AiMindMapRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.id]),
  });
  try {
    await deleteMindMap(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const previewData = ref<AiMindMapRespVO>(); // 预览的思维导图

/** 预览思维导图 */
async function openPreview(row: AiMindMapRespVO) {
  previewData.value = row;
  drawerApi.open();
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
      autoLoad: false,
      ajax: {
        query: async ({ page }, formValues) => {
          return await getMindMapPage({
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
  } as VxeTableGridOptions<AiMindMapRespVO>,
});

/** 初始化列表关联数据 */
onMounted(async () => {
  await refreshGridRelatedData();
  gridApi.query();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 思维导图" url="https://doc.iocoder.cn/ai/mindmap/" />
    </template>

    <Drawer class="w-3/5">
      <MindMapRight
        :content="previewData?.generatedContent"
        :input-tokens="previewData?.inputTokens"
        :output-tokens="previewData?.outputTokens"
        :total-tokens="previewData?.totalTokens"
        :show-usage="true"
      />
    </Drawer>
    <Grid table-title="思维导图管理列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('ui.cropper.preview'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              disabled: !row.generatedContent,
              onClick: openPreview.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:mind-map:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.id]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
