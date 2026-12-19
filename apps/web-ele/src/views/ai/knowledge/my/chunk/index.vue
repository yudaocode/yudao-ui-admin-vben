<!-- 知识库分段列表页：从文档行进入，可按 chunkId 精确定位 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeChunkRespVO } from '#/api/ai/knowledge/chunk';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum, KnowledgeChunkSourceEnum } from '@vben/constants';
import { parseId } from '@vben/utils';

import { ElLoading, ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteKnowledgeChunk,
  getKnowledgeChunkPage,
  updateKnowledgeChunkStatus,
} from '#/api/ai/knowledge/chunk';
import { getKnowledgeDocument } from '#/api/ai/knowledge/document';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import ChunkForm from './modules/form.vue';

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

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 查看、新增或编辑分段 */
function handleForm(type: 'create' | 'update' | 'view', id?: number) {
  formModalApi
    .setData({
      type,
      id,
      documentId: documentId.value,
      documentName: documentName.value,
    })
    .open();
}

/** 删除分段 */
async function handleDelete(row: AiKnowledgeChunkRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.id]),
  });
  try {
    await deleteKnowledgeChunk(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 更新分段状态 */
async function handleStatusChange(
  newStatus: number,
  row: AiKnowledgeChunkRespVO,
): Promise<boolean | undefined> {
  const text = newStatus === CommonStatusEnum.ENABLE ? '启用' : '停用';
  try {
    await confirm(`确认要"${text}"该分段吗?停用的分段不参与召回。`);
  } catch {
    return false;
  }
  await updateKnowledgeChunkStatus({ id: row.id!, status: newStatus });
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
        query: async ({ page }, formValues) =>
          getKnowledgeChunkPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            documentId: documentId.value,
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
  } as VxeTableGridOptions<AiKnowledgeChunkRespVO>,
});

/** 初始化 */
onMounted(async () => {
  // 如果文档 ID 不存在，显示错误提示并返回
  documentId.value = parseId(route.query.documentId);
  if (!documentId.value) {
    ElMessage.error('文档 ID 不存在，无法查看分段列表');
    await router.push({ name: 'AiKnowledgeDocument' });
    return;
  }
  // 读取路由参数：chunkId 来自召回测试等页面，用于定位到该分段
  const chunkId = parseId(route.query.chunkId);
  if (chunkId) {
    await gridApi.formApi.setFieldValue('id', chunkId);
  }
  // 加载所属文档：用于展示文档名称、返回文档列表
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
    <template #doc>
      <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
    </template>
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
              onClick: handleForm.bind(null, 'create', undefined),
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
              onClick: handleForm.bind(null, 'view', row.id),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              disabled: row.source === KnowledgeChunkSourceEnum.IMAGE,
              onClick: handleForm.bind(null, 'update', row.id),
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
