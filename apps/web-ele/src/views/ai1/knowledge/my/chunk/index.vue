<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeChunkApi } from '#/api/ai1/knowledge/chunk';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { ElLoading, ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteKnowledgeChunk,
  getKnowledgeChunkPage,
  updateKnowledgeChunkStatus,
} from '#/api/ai1/knowledge/chunk';
import { getKnowledgeDocument } from '#/api/ai1/knowledge/document';
import { $t } from '#/locales';

import { KnowledgeChunkSourceEnum } from '../../constants';
import { useGridColumns, useGridFormSchema } from './data';
import ChunkForm from './modules/form.vue';

/** AI 知识库分段：从文档行进入，可按 chunkId 精确定位 */
defineOptions({ name: 'AiKnowledgeChunk' });

const router = useRouter();
const route = useRoute();

const documentId = ref<number>(); // 所属文档编号
const documentName = ref(''); // 所属文档名称
const knowledgeId = ref<number>(); // 所属知识库编号，用于返回

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ChunkForm,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 查看/添加/修改操作 */
function openForm(type: 'create' | 'update' | 'view', id?: number) {
  formModalApi
    .setData({
      type,
      id,
      documentId: documentId.value,
      documentName: documentName.value,
    })
    .open();
}

/** 删除 */
async function handleDelete(row: AiKnowledgeChunkApi.KnowledgeChunk) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.id]),
  });
  try {
    await deleteKnowledgeChunk(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 修改状态 */
async function handleStatusChange(
  newStatus: number,
  row: AiKnowledgeChunkApi.KnowledgeChunk,
): Promise<boolean | undefined> {
  const text = newStatus === CommonStatusEnum.ENABLE ? '启用' : '停用';
  try {
    await confirm(`确认要"${text}"该分段吗?停用的分段不参与召回。`);
  } catch {
    return false;
  }
  await updateKnowledgeChunkStatus({ id: row.id, status: newStatus });
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
  return true;
}

/** 返回文档列表 */
function handleBack() {
  router.push({
    name: 'AiKnowledgeDocument',
    query: { knowledgeId: knowledgeId.value },
  });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(handleStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async ({ page }, formValues) => {
          return await getKnowledgeChunkPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            documentId: documentId.value,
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
  } as VxeTableGridOptions<AiKnowledgeChunkApi.KnowledgeChunk>,
});

/** 初始化 */
onMounted(async () => {
  // 如果文档 ID 不存在，显示错误提示并返回
  if (!route.query.documentId) {
    ElMessage.error('文档 ID 不存在，无法查看分段列表');
    await router.push({ name: 'AiKnowledgeDocument' });
    return;
  }
  // 读取路由参数：chunkId 来自召回测试等页面，用于定位到该分段
  documentId.value = Number(route.query.documentId);
  if (route.query.chunkId) {
    await gridApi.formApi.setFieldValue('id', Number(route.query.chunkId));
  }
  // 获得所属文档：用于展示文档名称、返回文档列表
  try {
    const document = await getKnowledgeDocument(documentId.value);
    documentName.value = document.name;
    knowledgeId.value = document.knowledgeId;
  } catch {}
  // 查询分段列表
  await gridApi.query();
});
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />
    <Grid table-title="分段列表">
      <template #toolbar-actions>
        <span class="ml-2 mr-1 text-sm">所属文档</span>
        <ElTag type="info">
          {{ documentName || `文档#${documentId ?? ''}` }}
        </ElTag>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增分段',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              onClick: openForm.bind(null, 'create', undefined),
            },
            {
              label: '返回文档',
              icon: 'lucide:arrow-left',
              onClick: handleBack,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '查看',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              onClick: openForm.bind(null, 'view', row.id),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              disabled: row.source === KnowledgeChunkSourceEnum.IMAGE,
              onClick: openForm.bind(null, 'update', row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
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
