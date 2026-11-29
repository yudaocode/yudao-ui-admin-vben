<script lang="ts" setup>
import type { AiKnowledgeDocumentApi } from '#/api/ai1/knowledge/document';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';
import { downloadFileFromUrl, openWindow } from '@vben/utils';

import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElEmpty,
  ElImage,
  ElScrollbar,
  ElTag,
} from 'element-plus';

import { getKnowledgeDocumentImageList } from '#/api/ai1/knowledge/document';

/** AI 知识库文档图片：按页定位、原图、来源、OCR 文本 */
defineOptions({ name: 'KnowledgeDocumentImages' });

const router = useRouter();

const loading = ref(false);
const knowledgeDocument = ref<AiKnowledgeDocumentApi.KnowledgeDocument>();
const images = ref<AiKnowledgeDocumentApi.KnowledgeDocumentImage[]>([]);
const current = ref<AiKnowledgeDocumentApi.KnowledgeDocumentImage>();

const getModalTitle = computed(
  () => `文档图片 · ${knowledgeDocument.value?.name || ''}`,
);

/** 按页码分组，页内按顺序 */
const groups = computed(() => {
  const map = new Map<
    number,
    AiKnowledgeDocumentApi.KnowledgeDocumentImage[]
  >();
  images.value.forEach((item) => {
    const key = item.pageNo ?? 0;
    map.set(key, [...(map.get(key) || []), item]);
  });
  return [...map.entries()]
    .toSorted((a, b) => a[0] - b[0])
    .map(([pageNo, list]) => ({
      pageNo,
      list: list.toSorted((a, b) => (a.sort ?? 0) - (b.sort ?? 0)),
    }));
});

/** 统计：均由图片列表得出，「涉及页」只是有图片的页数，不是文档总页数 */
const stats = computed(() => [
  { label: '图片', value: images.value.length },
  {
    label: '涉及页',
    value: new Set(
      images.value.filter((item) => item.pageNo).map((item) => item.pageNo),
    ).size,
  },
  {
    label: '有 OCR 文本',
    value: images.value.filter((item) => item.ocrText).length,
  },
]);

/** 图片标题：图号 + 图题，都没有时用图片编号兜底 */
function getTitle(item: AiKnowledgeDocumentApi.KnowledgeDocumentImage) {
  return (
    [item.figureNo, item.figureTitle].filter(Boolean).join(' ') ||
    `图片 #${item.id}`
  );
}

/** 新窗口查看原图 */
function handleOpenOrigin() {
  if (!current.value) {
    return;
  }
  openWindow(current.value.url, { target: '_blank' });
}

/** 跳转到关联分段 */
async function handleChunk() {
  if (!current.value?.chunkId || !knowledgeDocument.value) {
    return;
  }
  const query = {
    documentId: knowledgeDocument.value.id,
    chunkId: current.value.chunkId,
  };
  await modalApi.close();
  router.push({ name: 'AiKnowledgeChunk', query });
}

/** 下载原图 */
function handleDownloadImage() {
  if (!current.value) {
    return;
  }
  downloadFileFromUrl({ source: current.value.url });
}

const [Modal, modalApi] = useVbenModal({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const row = modalApi.getData() as AiKnowledgeDocumentApi.KnowledgeDocument;
    knowledgeDocument.value = row;
    images.value = [];
    current.value = undefined;
    if (!row?.id) {
      return;
    }
    loading.value = true;
    try {
      images.value = await getKnowledgeDocumentImageList(row.id);
      current.value = groups.value[0]?.list[0];
    } finally {
      loading.value = false;
    }
  },
});
</script>

<template>
  <Modal :title="getModalTitle" class="w-[min(960px,94vw)]">
    <div v-loading="loading" class="min-h-[360px] px-4">
      <ElEmpty
        v-if="!loading && images.length === 0"
        description="该文档没有提取到图片"
      />
      <div
        v-else-if="images.length > 0"
        class="flex flex-col gap-4 md:flex-row"
      >
        <!-- 左侧：统计 + 按页选图 -->
        <div class="flex w-full flex-shrink-0 flex-col md:w-[280px]">
          <div class="mb-3 grid grid-cols-3 gap-2">
            <div
              v-for="item in stats"
              :key="item.label"
              class="rounded bg-gray-100 px-2 py-1.5 dark:bg-gray-800"
            >
              <div class="text-lg font-semibold leading-6">
                {{ item.value }}
              </div>
              <div class="whitespace-nowrap text-xs text-gray-500">
                {{ item.label }}
              </div>
            </div>
          </div>
          <ElScrollbar max-height="500px">
            <div v-for="group in groups" :key="group.pageNo" class="mb-3 pr-2">
              <div
                class="mb-1.5 flex justify-between text-xs font-semibold text-gray-500"
              >
                <span>
                  {{ group.pageNo ? `第 ${group.pageNo} 页` : '未知页码' }}
                </span>
                <span>{{ group.list.length }} 张</span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <div
                  v-for="item in group.list"
                  :key="item.id"
                  class="cursor-pointer overflow-hidden rounded border border-solid"
                  :class="
                    current?.id === item.id
                      ? 'border-primary bg-primary/10 shadow-[0_0_0_1px_hsl(var(--primary))]'
                      : 'border-gray-200 hover:border-primary/60 dark:border-gray-700'
                  "
                  @click="current = item"
                >
                  <div class="relative">
                    <ElImage
                      :src="item.url"
                      fit="cover"
                      class="block h-[72px] w-full"
                    />
                    <ElTag
                      v-if="item.ocrText"
                      size="small"
                      type="success"
                      effect="dark"
                      class="absolute right-1 top-1"
                    >
                      OCR
                    </ElTag>
                  </div>
                  <div
                    class="truncate px-1.5 py-1 text-xs"
                    :title="getTitle(item)"
                  >
                    {{ getTitle(item) }}
                  </div>
                </div>
              </div>
            </div>
          </ElScrollbar>
        </div>
        <!-- 右侧：原图、来源与 OCR -->
        <div v-if="current" class="min-w-0 flex-1">
          <div class="mb-2 flex items-start justify-between gap-3">
            <div class="min-w-0">
              <span class="break-words text-[15px] font-semibold">
                {{ getTitle(current) }}
              </span>
              <ElTag
                size="small"
                class="ml-2"
                :type="current.ocrText ? 'success' : 'info'"
                disable-transitions
              >
                {{ current.ocrText ? '有 OCR 文本' : '无 OCR 文本' }}
              </ElTag>
            </div>
            <div class="flex-shrink-0 whitespace-nowrap">
              <ElButton type="primary" link @click="handleOpenOrigin">
                查看原图
              </ElButton>
              <ElButton type="primary" link @click="handleDownloadImage">
                下载
              </ElButton>
            </div>
          </div>
          <div class="rounded bg-gray-100 p-2 dark:bg-gray-800">
            <ElImage
              :src="current.url"
              :preview-src-list="[current.url]"
              preview-teleported
              fit="contain"
              class="block h-[220px] w-full md:h-[300px]"
            />
          </div>
          <ElDescriptions :column="2" border size="small" class="mt-3">
            <ElDescriptionsItem label="来源页" label-class-name="!w-[88px]">
              {{ current.pageNo ?? '-' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem label="页内顺序" label-class-name="!w-[88px]">
              {{ current.sort ?? '-' }}
            </ElDescriptionsItem>
            <ElDescriptionsItem
              v-if="current.sectionTitle"
              label="章节"
              :span="2"
            >
              {{ current.sectionTitle }}
            </ElDescriptionsItem>
            <ElDescriptionsItem
              v-if="current.chunkId"
              label="关联分段"
              :span="2"
            >
              <ElButton type="primary" link @click="handleChunk">
                #{{ current.chunkId }}
              </ElButton>
            </ElDescriptionsItem>
            <ElDescriptionsItem v-if="current.caption" label="图注" :span="2">
              <div class="whitespace-pre-wrap break-words">
                {{ current.caption }}
              </div>
            </ElDescriptionsItem>
          </ElDescriptions>
          <template v-if="current.ocrText">
            <div class="mb-1 mt-3 text-[13px] font-semibold">OCR 文本</div>
            <div
              class="max-h-[180px] overflow-y-auto whitespace-pre-wrap break-words rounded bg-gray-100 px-3 py-2 text-[13px] leading-[22px] dark:bg-gray-800"
            >
              {{ current.ocrText }}
            </div>
          </template>
        </div>
      </div>
    </div>
  </Modal>
</template>
