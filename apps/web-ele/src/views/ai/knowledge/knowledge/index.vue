<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeKnowledgeApi } from '#/api/ai/knowledge/knowledge';

import { confirm, DocAlert, Page } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getKnowledgePage,
  updateKnowledgePublicStatus,
} from '#/api/ai/knowledge/knowledge';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';

/** AI 知识库管理：仅负责查询、公开/不公开；新建、修改、删除在【我的知识库】 */
/** 公开 / 不公开 */
async function handlePublicStatus(row: AiKnowledgeKnowledgeApi.Knowledge) {
  const newStatus = !row.publicStatus;
  try {
    await confirm(
      `确认要将知识库【${row.name}】设为【${newStatus ? '公开' : '不公开'}】吗？`,
    );
  } catch {
    return;
  }
  await updateKnowledgePublicStatus(row.id!, newStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.query();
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
          return await getKnowledgePage({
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
  } as VxeTableGridOptions<AiKnowledgeKnowledgeApi.Knowledge>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
    </template>
    <Grid table-title="AI 知识库列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'primary',
              link: true,
              icon: row.publicStatus ? 'lucide:eye-off' : 'lucide:eye',
              auth: ['ai:knowledge:update'],
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
