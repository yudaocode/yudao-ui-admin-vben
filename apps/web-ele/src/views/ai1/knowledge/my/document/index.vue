<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiKnowledgeDocumentApi } from '#/api/ai1/knowledge/document';

import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElButton, ElLoading, ElMessage, ElTooltip } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteKnowledgeDocument,
  deleteKnowledgeDocumentList,
  getKnowledgeDocumentPage,
  rechunkKnowledgeDocument,
  reprocessKnowledgeDocumentList,
} from '#/api/ai1/knowledge/document';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

import {
  isKnowledgeDocumentProcessing,
  isKnowledgeDocumentUnfinished,
  KnowledgeChunkStrategyEnum,
  KnowledgeDocumentProcessStatusEnum,
} from '../../constants';
import { useGridColumns, useGridFormSchema } from './data';
import ImagesModal from './modules/images.vue';
import PreviewModal from './modules/preview.vue';

/** AI 知识库文档 列表 */
defineOptions({ name: 'KnowledgeDocument' });

const route = useRoute();
const router = useRouter();

const knowledgeId = ref<number>(); // 所属知识库编号
const checkedIds = ref<number[]>([]); // 选中的文档编号
let pollingTimer: ReturnType<typeof setTimeout> | undefined;

const [PreviewFormModal, previewModalApi] = useVbenModal({
  connectedComponent: PreviewModal,
  destroyOnClose: true,
});
const [ImagesFormModal, imagesModalApi] = useVbenModal({
  connectedComponent: ImagesModal,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 存在处理中的文档时 5 秒后自动刷新 */
function schedulePolling(list: AiKnowledgeDocumentApi.KnowledgeDocument[]) {
  clearTimeout(pollingTimer);
  if (list.some((item) => isKnowledgeDocumentUnfinished(item))) {
    pollingTimer = setTimeout(handleRefresh, 5000);
  }
}

/** 选中行变化 */
function handleRowCheckboxChange({
  records,
}: {
  records: AiKnowledgeDocumentApi.KnowledgeDocument[];
}) {
  checkedIds.value = records.map((item) => item.id);
}

/** 取消选择 */
function handleClearSelection() {
  gridApi.grid.clearCheckboxRow();
  checkedIds.value = [];
}

/** 跳转到导入文档页面 */
function handleCreate() {
  router.push({
    name: 'AiKnowledgeDocumentCreate',
    query: { knowledgeId: knowledgeId.value },
  });
}

/** 跳转到单文档分段设置页面 */
function handleUpdate(id: number) {
  router.push({
    name: 'AiKnowledgeDocumentUpdate',
    query: { id, knowledgeId: knowledgeId.value },
  });
}

/** 返回知识库列表 */
function handleBack() {
  router.push({ name: 'AiKnowledgeConfig' });
}

/** 跳转到知识库分段页面 */
function handleChunk(id: number) {
  router.push({ name: 'AiKnowledgeChunk', query: { documentId: id } });
}

/** 预览原文 */
function handlePreview(row: AiKnowledgeDocumentApi.KnowledgeDocument) {
  previewModalApi.setData({ id: row.id }).open();
}

/** 下载文档 */
function handleDownload(row: AiKnowledgeDocumentApi.KnowledgeDocument) {
  window.open(row.url, '_blank');
}

/** 查看图片 */
function handleImages(row: AiKnowledgeDocumentApi.KnowledgeDocument) {
  imagesModalApi.setData(row).open();
}

/** 重新解析 */
async function handleReparse(row: AiKnowledgeDocumentApi.KnowledgeDocument) {
  const tip = row.processErrorMessage
    ? `上次失败原因：${row.processErrorMessage}。`
    : '';
  try {
    await confirm(
      `${tip}将按知识库当前的解析设置重新读取原文，分段规则不变；分段、索引和已提取图片按新结果更新。确认重新解析【${row.name}】吗？`,
    );
  } catch {
    return;
  }
  await reprocessKnowledgeDocumentList([row.id]);
  ElMessage.success('已开始重新解析');
  handleRefresh();
}

/** 重新分段 */
async function handleRechunk(row: AiKnowledgeDocumentApi.KnowledgeDocument) {
  const smartTip =
    row.chunkStrategy === KnowledgeChunkStrategyEnum.SMART
      ? '智能分段会重新调用分段模型（会产生模型费用）。'
      : '';
  try {
    await confirm(
      `将按该文档保存的分段规则、Token 上限和分段重叠重建正文分段，原件与图片仍可预览。${smartTip}确认重新分段【${row.name}】吗？`,
    );
  } catch {
    return;
  }
  await rechunkKnowledgeDocument(row.id);
  ElMessage.success('已开始重新分段');
  handleRefresh();
}

/** 批量重新处理：处理中的文档由后端自动跳过 */
async function handleBatchReprocess() {
  try {
    await confirm(
      `确认重新处理选中的 ${checkedIds.value.length} 份文档吗？处理中的文档将自动跳过。`,
    );
  } catch {
    return;
  }
  await reprocessKnowledgeDocumentList(checkedIds.value);
  ElMessage.success('已开始重新处理');
  handleRefresh();
}

/** 删除 */
async function handleDelete(row: AiKnowledgeDocumentApi.KnowledgeDocument) {
  try {
    await confirm(
      `删除文档【${row.name}】会一并移除其分段、索引和已提取图片，是否确认？`,
    );
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteKnowledgeDocument(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 批量删除 */
async function handleBatchDelete() {
  try {
    await confirm(
      `将删除选中的 ${checkedIds.value.length} 份文档，并一并移除其分段、索引和已提取图片，是否确认？`,
    );
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deletingBatch'),
  });
  try {
    await deleteKnowledgeDocumentList(checkedIds.value);
    checkedIds.value = [];
    ElMessage.success($t('ui.actionMessage.operationSuccess'));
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
      autoLoad: false,
      ajax: {
        query: async ({ page }, formValues) => {
          const data = await getKnowledgeDocumentPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            knowledgeId: knowledgeId.value,
          });
          checkedIds.value = [];
          schedulePolling(data.list);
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
  } as VxeTableGridOptions<AiKnowledgeDocumentApi.KnowledgeDocument>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});

/** 初始化 */
onMounted(() => {
  // 如果知识库 ID 不存在，显示错误提示并关闭页面
  if (!route.query.knowledgeId) {
    ElMessage.error('知识库 ID 不存在，无法查看文档列表');
    router.push({ name: 'AiKnowledgeConfig' });
    return;
  }
  knowledgeId.value = Number(route.query.knowledgeId);
  gridApi.query();
});

onBeforeUnmount(() => {
  clearTimeout(pollingTimer);
});
</script>

<template>
  <Page auto-content-height>
    <PreviewFormModal />
    <ImagesFormModal />
    <Grid table-title="知识库文档列表">
      <template #toolbar-actions>
        <!-- 批量操作工具条 -->
        <div v-if="checkedIds.length > 0" class="ml-2 flex items-center gap-2">
          <span class="text-sm">已选 {{ checkedIds.length }} 项</span>
          <ElButton size="small" @click="handleBatchReprocess">
            批量重新处理
          </ElButton>
          <ElButton size="small" type="danger" plain @click="handleBatchDelete">
            批量删除
          </ElButton>
          <ElButton size="small" link @click="handleClearSelection">
            取消选择
          </ElButton>
        </div>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '导入文档',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              onClick: handleCreate,
            },
            {
              label: '返回知识库',
              icon: 'lucide:arrow-left',
              onClick: handleBack,
            },
          ]"
        />
      </template>
      <template #imageCount="{ row }">
        <ElButton
          v-if="row.imageCount"
          type="primary"
          link
          @click="handleImages(row)"
        >
          查看图片（{{ row.imageCount }}）
        </ElButton>
        <span v-else>-</span>
      </template>
      <template #processStatus="{ row }">
        <div class="flex items-center justify-center">
          <DictTag
            :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS"
            :value="row.processStatus"
          />
          <ElTooltip
            v-if="row.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
            :content="row.processErrorMessage || '处理失败'"
            placement="top"
          >
            <IconifyIcon icon="lucide:circle-alert" class="ml-1 text-red-500" />
          </ElTooltip>
        </div>
      </template>
      <template #processErrorMessage="{ row }">
        <span
          v-if="row.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
          class="text-red-500"
        >
          {{ row.processErrorMessage || '-' }}
        </span>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '重试',
              type: 'warning',
              link: true,
              icon: ACTION_ICON.REFRESH,
              ifShow:
                row.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL,
              onClick: handleReparse.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              onClick: handleUpdate.bind(null, row.id),
            },
            {
              label: '分段',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.BOOK,
              onClick: handleChunk.bind(null, row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              disabled: isKnowledgeDocumentProcessing(row),
              onClick: handleDelete.bind(null, row),
            },
          ]"
          :drop-down-actions="[
            {
              label: '预览原文',
              type: 'primary',
              link: true,
              onClick: handlePreview.bind(null, row),
            },
            {
              label: '下载文档',
              type: 'primary',
              link: true,
              onClick: handleDownload.bind(null, row),
            },
            {
              label: '查看图片',
              type: 'primary',
              link: true,
              disabled: !row.imageCount,
              onClick: handleImages.bind(null, row),
            },
            {
              label: '重新解析',
              type: 'primary',
              link: true,
              disabled: isKnowledgeDocumentProcessing(row),
              onClick: handleReparse.bind(null, row),
            },
            {
              label: '重新分段',
              type: 'primary',
              link: true,
              disabled: isKnowledgeDocumentProcessing(row),
              onClick: handleRechunk.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
