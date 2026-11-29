<script lang="ts" setup>
import type { PropType } from 'vue';

import type { AiKnowledgeDocumentApi } from '#/api/ai1/knowledge/document';

import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import { Button, Tag } from 'ant-design-vue';

import {
  getKnowledgeDocument,
  getKnowledgeDocumentProcessList,
} from '#/api/ai1/knowledge/document';
import { DictTag } from '#/components/dict-tag';

import {
  KnowledgeDocumentProcessStatusEnum,
  KnowledgeImportResultEnum,
  KnowledgeImportResultOptions,
} from '../../../../constants';

const props = defineProps({
  modelValue: {
    type: Object as PropType<any>,
    required: true,
  },
});

const parent = inject('parent') as any;
const documents = ref<AiKnowledgeDocumentApi.KnowledgeDocument[]>([]); // 实际导入的文档及其处理结果
let pollingTimer: ReturnType<typeof setTimeout> | undefined;

/** 没有被导入的文件：跳过、不导入 */
const skippedItems = computed(
  () =>
    (props.modelValue.importItems || []).filter(
      (item: any) =>
        item.result === KnowledgeImportResultEnum.SKIP ||
        item.result === KnowledgeImportResultEnum.CONFLICT,
    ) as { message: string; name: string; result: number }[],
);

/** 判断文件处理是否结束（完成或失败） */
function isFinished(doc: AiKnowledgeDocumentApi.KnowledgeDocument) {
  return (
    doc.processStatus === KnowledgeDocumentProcessStatusEnum.SUCCESS ||
    doc.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL
  );
}

/** 判断所有文件是否都处理结束 */
const allProcessComplete = computed(() =>
  documents.value.every((doc) => isFinished(doc)),
);

/** 完成按钮点击事件处理 */
function handleComplete() {
  if (parent?.exposed?.handleBack) {
    parent.exposed.handleBack();
  }
}

/** 轮询文档处理进度 */
async function pollProcess() {
  const ids = documents.value.map((doc) => doc.id);
  try {
    const result = await getKnowledgeDocumentProcessList(ids);
    documents.value = documents.value.map((doc) => {
      const info = result.find((item) => item.id === doc.id);
      return info ? { ...doc, ...info } : doc;
    });
    if (!allProcessComplete.value) {
      pollingTimer = setTimeout(pollProcess, 3000);
    }
  } catch (error) {
    console.error('获取处理进度失败:', error);
    pollingTimer = setTimeout(pollProcess, 5000);
  }
}

onMounted(async () => {
  const ids = (props.modelValue.documentIds || []) as number[];
  if (ids.length === 0) {
    return;
  }
  documents.value = await Promise.all(
    ids.map((id) => getKnowledgeDocument(id)),
  );
  if (!allProcessComplete.value) {
    pollingTimer = setTimeout(pollProcess, 2000);
  }
});

onBeforeUnmount(() => {
  clearTimeout(pollingTimer);
});
</script>

<template>
  <div>
    <div v-if="documents.length === 0" class="py-5 text-center text-gray-400">
      没有新增文档：重复文件已按知识库的冲突动作处理。
    </div>
    <!-- 未导入的文件（跳过、不导入） -->
    <div
      v-for="item in skippedItems"
      :key="item.name"
      class="mt-2 text-[13px] text-gray-500"
    >
      <Tag
        :color="KnowledgeImportResultOptions[item.result]?.color"
        class="mr-2"
      >
        {{ KnowledgeImportResultOptions[item.result]?.label }}
      </Tag>
      {{ item.name }}：{{ item.message }}
    </div>
    <!-- 文件处理结果 -->
    <div class="mt-4 grid grid-cols-1 gap-2">
      <div
        v-for="doc in documents"
        :key="doc.id"
        class="flex items-center rounded-sm border-l-4 border-l-blue-500 px-3 py-1.5 shadow-sm transition-all duration-300 hover:bg-blue-50 dark:hover:bg-blue-950"
      >
        <div class="mr-2.5 flex min-w-[200px] items-center">
          <IconifyIcon icon="lucide:file-text" class="mr-2 text-blue-500" />
          <span class="break-all text-[13px]">{{ doc.name }}</span>
        </div>
        <div class="flex-1">
          <DictTag
            :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS"
            :value="doc.processStatus"
          />
          <span
            v-if="doc.processErrorMessage"
            class="ml-2 text-xs text-red-500"
          >
            {{ doc.processErrorMessage }}
          </span>
        </div>
        <div class="ml-2.5 text-[13px] text-gray-500">
          分段 {{ doc.chunkCount ?? '-' }} · 图片 {{ doc.imageCount ?? 0 }} ·
          {{
            getDictLabel(
              DICT_TYPE.AI_KNOWLEDGE_CHUNK_STRATEGY,
              doc.chunkStrategy,
            )
          }}
          · Token 上限 {{ doc.chunkMaxTokens ?? '-' }}
        </div>
      </div>
    </div>

    <!-- 底部完成按钮 -->
    <div class="mt-5 flex justify-end">
      <Button
        type="primary"
        :class="{ '!bg-green-500 !border-green-500': allProcessComplete }"
        :disabled="documents.length > 0 && !allProcessComplete"
        @click="handleComplete"
      >
        完成
      </Button>
    </div>
  </div>
</template>
