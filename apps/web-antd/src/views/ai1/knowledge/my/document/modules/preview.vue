<script lang="ts" setup>
import type { Ref } from 'vue';

import type { AiKnowledgeDocumentApi } from '#/api/ai1/knowledge/document';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { AiKnowledgeDocumentPreviewTypeEnum, DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { downloadFileFromUrl } from '@vben/utils';

import {
  Alert,
  Button,
  Descriptions,
  Empty,
  Image,
  Spin,
  TabPane,
  Tabs,
  Tag,
  Tooltip,
} from 'ant-design-vue';

import { previewKnowledgeDocument } from '#/api/ai1/knowledge/document';
import { DictTag } from '#/components/dict-tag';
import { MarkdownView } from '#/components/markdown-view';

import { KnowledgeParseEngineEnum } from '../../../constants';

/** AI 知识库文档预览：原文、Markdown 和解析摘要 */
defineOptions({ name: 'KnowledgeDocumentPreview' });

type PreviewType =
  (typeof AiKnowledgeDocumentPreviewTypeEnum)[keyof typeof AiKnowledgeDocumentPreviewTypeEnum];

const loading = ref(false);
const activeTab = ref<PreviewType>(AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL);
const docId = ref<number>();
const doc = ref<AiKnowledgeDocumentApi.KnowledgeDocumentPreview>();
const original = ref<AiKnowledgeDocumentApi.KnowledgeDocumentPreview>();
const markdown = ref<AiKnowledgeDocumentApi.KnowledgeDocumentPreview>();
const summaryResp = ref<AiKnowledgeDocumentApi.KnowledgeDocumentPreview>();
const summary = computed(() => summaryResp.value?.summary);

const originType = computed(() => {
  const ext = (
    doc.value?.fileType ||
    doc.value?.name?.split('.').pop() ||
    ''
  ).toLowerCase();
  if (ext === 'pdf') {
    return 'pdf';
  }
  if (['gif', 'jpeg', 'jpg', 'png', 'webp'].includes(ext)) {
    return 'image';
  }
  return 'text';
});

const getTitle = computed(() => `文档预览 · ${doc.value?.name || ''}`);

/** 按页签加载对应内容 */
async function loadTab(type: PreviewType) {
  if (!docId.value) {
    return;
  }
  const cache: Ref<
    AiKnowledgeDocumentApi.KnowledgeDocumentPreview | undefined
  > = {
    [AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL]: original,
    [AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN]: markdown,
    [AiKnowledgeDocumentPreviewTypeEnum.SUMMARY]: summaryResp,
  }[type];
  if (cache.value) {
    return;
  }
  loading.value = true;
  try {
    cache.value = await previewKnowledgeDocument(docId.value, type);
    doc.value = doc.value || cache.value;
  } finally {
    loading.value = false;
  }
}

/** 下载原文 */
function handleDownload() {
  if (!doc.value?.url) {
    return;
  }
  downloadFileFromUrl({ source: doc.value.url, fileName: doc.value.name });
}

const [Modal, modalApi] = useVbenModal({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as undefined | { id: number };
    docId.value = data?.id;
    activeTab.value = AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL;
    doc.value = undefined;
    original.value = undefined;
    markdown.value = undefined;
    summaryResp.value = undefined;
    await loadTab(AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL);
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[900px]">
    <Spin :spinning="loading">
      <Tabs
        v-model:active-key="activeTab"
        class="mx-4"
        @change="(key) => loadTab(key as PreviewType)"
      >
        <TabPane :key="AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL" tab="原文">
          <div class="min-h-[300px]">
            <iframe
              v-if="originType === 'pdf'"
              :src="doc?.url"
              class="h-[560px] w-full border-0"
            ></iframe>
            <div v-else-if="originType === 'image'" class="text-center">
              <Image :src="doc?.url" class="max-h-[560px] object-contain" />
            </div>
            <template v-else-if="original?.content">
              <Alert
                type="info"
                show-icon
                class="mb-2"
                message="该类型在线展示解析后的纯文本，需要查看原文件请下载"
              />
              <pre class="max-h-[560px] overflow-auto whitespace-pre-wrap">{{
                original.content
              }}</pre>
            </template>
            <Empty v-else description="暂无可展示的原文，请下载原文件" />
          </div>
          <div class="mt-2 text-right">
            <Button type="link" @click="handleDownload">下载原文</Button>
          </div>
        </TabPane>
        <TabPane
          :key="AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN"
          tab="Markdown"
        >
          <template v-if="markdown?.mdContent">
            <Alert
              v-if="markdown.mdSource === 'ORIGINAL'"
              type="info"
              show-icon
              class="mb-2"
              message="Markdown 源文件原文（Tika 读取），不是 Docling 转换结果"
            />
            <MarkdownView :content="markdown.mdContent" />
          </template>
          <Empty
            v-else
            :description="markdown?.mdEmptyReason || '解析器未产出 Markdown'"
          />
        </TabPane>
        <TabPane
          :key="AiKnowledgeDocumentPreviewTypeEnum.SUMMARY"
          tab="解析摘要"
        >
          <Descriptions v-if="summary" :column="2" bordered size="small">
            <Descriptions.Item label="页数">
              {{ summary.pageCount ?? '-' }}
            </Descriptions.Item>
            <Descriptions.Item label="结构元素">
              {{ summary.elementCount ?? '-' }}
            </Descriptions.Item>
            <Descriptions.Item label="表格">
              {{ summary.tableCount ?? '-' }}
            </Descriptions.Item>
            <Descriptions.Item label="图片">
              {{ summary.imageCount ?? 0 }}
            </Descriptions.Item>
            <Descriptions.Item label="分段数">
              {{ summary.chunkCount ?? '-' }}
            </Descriptions.Item>
            <Descriptions.Item label="字符数">
              {{ summary.contentLength ?? '-' }}
            </Descriptions.Item>
            <Descriptions.Item label="Token 数">
              {{ summary.tokens ?? '-' }}
            </Descriptions.Item>
            <Descriptions.Item>
              <template #label>
                <span class="inline-flex items-center">
                  解析引擎
                  <Tooltip
                    title="Tika 直接读取文档正文，无需独立服务，PDF 内图片可由 PDFBox 提取；Docling 为独立解析服务，可配置扫描页 OCR 与表格结构识别"
                  >
                    <IconifyIcon icon="lucide:circle-help" class="ml-1" />
                  </Tooltip>
                </span>
              </template>
              <Tag
                v-if="
                  summary.parseSnapshot?.engine ===
                  KnowledgeParseEngineEnum.BUILTIN
                "
              >
                Tika
              </Tag>
              <DictTag
                v-else
                :type="DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE"
                :value="summary.parseSnapshot?.engine"
              />
            </Descriptions.Item>
            <Descriptions.Item label="解析快照" :span="2">
              <pre class="m-0 whitespace-pre-wrap break-all text-xs">{{
                JSON.stringify(summary.parseSnapshot || {}, null, 2)
              }}</pre>
            </Descriptions.Item>
            <Descriptions.Item label="引擎信息" :span="2">
              <pre class="m-0 whitespace-pre-wrap break-all text-xs">{{
                JSON.stringify(summary.engineMetadata || {}, null, 2)
              }}</pre>
            </Descriptions.Item>
            <Descriptions.Item
              v-if="summary.splitter"
              label="实际切分器"
              :span="2"
            >
              {{ summary.splitter }}
            </Descriptions.Item>
          </Descriptions>
          <Empty v-else description="暂无解析摘要" />
        </TabPane>
      </Tabs>
    </Spin>
  </Modal>
</template>
