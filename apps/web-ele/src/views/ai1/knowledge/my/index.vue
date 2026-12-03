<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeApi } from '#/api/ai1/knowledge';

import { onBeforeUnmount } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';

import { ElAvatar, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteKnowledgeMy,
  getKnowledgeMyPage,
  rebuildKnowledgeIndex,
} from '#/api/ai1/knowledge';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

import KnowledgeForm from '../components/knowledge-form.vue';
import {
  KnowledgeRetrievalModeEnum,
  KnowledgeSearchIndexStatusEnum,
} from '../constants';
import { useGridColumns, useGridFormSchema } from './data';

/** AI 知识库配置：个人列表；公开知识库在独立的「知识库市场」浏览 */
defineOptions({ name: 'AiKnowledgeConfig' });

const router = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: KnowledgeForm,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 有全文索引重建中的库时，每 3 秒刷新一次状态，直到全部结束 */
let indexPollingTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleIndexPolling(list: AiKnowledgeApi.Knowledge[]) {
  clearTimeout(indexPollingTimer);
  indexPollingTimer = undefined;
  if (
    list.some(
      (row) =>
        row.searchIndexStatus === KnowledgeSearchIndexStatusEnum.BUILDING,
    )
  ) {
    indexPollingTimer = setTimeout(handleRefresh, 3000);
  }
}

/** 新增 */
function handleCreate() {
  formModalApi.setData({ type: 'create' }).open();
}

/** 编辑 */
function handleEdit(row: AiKnowledgeApi.Knowledge) {
  formModalApi.setData({ type: 'update', id: row.id }).open();
}

/** 文档管理：本人始终可新增、编辑、删除文档与分段 */
function handleDocument(row: AiKnowledgeApi.Knowledge) {
  router.push({ name: 'AiKnowledgeDocument', query: { knowledgeId: row.id } });
}

/** 跳转到文档召回测试页面 */
function handleRetrieval(row: AiKnowledgeApi.Knowledge) {
  router.push({ name: 'AiKnowledgeRetrieval', query: { knowledgeId: row.id } });
}

/** 重建全文索引 */
async function handleRebuildIndex(row: AiKnowledgeApi.Knowledge) {
  try {
    await confirm(
      `确认重建知识库【${row.name}】的全文索引吗？后台重建期间原有索引继续可检索。`,
    );
  } catch {
    return;
  }
  await rebuildKnowledgeIndex(row.id!);
  ElMessage.success('已开始后台重建，可在列表查看状态');
  handleRefresh();
}

/** 删除 */
async function handleDelete(row: AiKnowledgeApi.Knowledge) {
  const agentTip = row.agentCount ? `被 ${row.agentCount} 个 Agent 引用，` : '';
  try {
    await confirm(`${agentTip}是否确认删除该知识库？`);
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteKnowledgeMy(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 打开知识库市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function handleMarket() {
  router.push({ name: 'AiKnowledgeMarket' });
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
          const data = await getKnowledgeMyPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
          scheduleIndexPolling(data.list);
          return data;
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
  } as VxeTableGridOptions<AiKnowledgeApi.Knowledge>,
});

onBeforeUnmount(() => {
  clearTimeout(indexPollingTimer);
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid table-title="我的知识库">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['知识库']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              onClick: handleCreate,
            },
            {
              label: '知识库市场',
              icon: 'lucide:store',
              onClick: handleMarket,
            },
          ]"
        />
      </template>
      <template #name="{ row }">
        <div class="flex items-center">
          <ElAvatar :size="28" :src="row.avatar" class="mr-2 flex-shrink-0">
            {{ row.name?.slice(0, 1) }}
          </ElAvatar>
          <span class="truncate">{{ row.name }}</span>
        </div>
      </template>
      <template #searchIndexStatus="{ row }">
        <DictTag
          v-if="row.retrievalMode !== KnowledgeRetrievalModeEnum.VECTOR"
          :type="DICT_TYPE.AI_KNOWLEDGE_SEARCH_INDEX_STATUS"
          :value="row.searchIndexStatus"
        />
        <span v-else>未使用</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: '文档',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.BOOK,
              onClick: handleDocument.bind(null, row),
            },
            {
              label: '召回测试',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.SEARCH,
              onClick: handleRetrieval.bind(null, row),
            },
          ]"
          :drop-down-actions="[
            {
              label:
                row.searchIndexStatus === KnowledgeSearchIndexStatusEnum.FAIL
                  ? '重试全文索引'
                  : '重建全文索引',
              type: 'primary',
              link: true,
              disabled:
                row.retrievalMode === KnowledgeRetrievalModeEnum.VECTOR ||
                row.searchIndexStatus ===
                  KnowledgeSearchIndexStatusEnum.BUILDING,
              onClick: handleRebuildIndex.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
