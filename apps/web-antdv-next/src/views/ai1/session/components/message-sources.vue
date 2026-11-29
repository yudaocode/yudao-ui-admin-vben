<script lang="ts" setup>
import type { AiSessionMessageApi } from '#/api/ai1/session/message';
import type { AiSessionMessageItem } from '#/views/ai1/utils/session';

import { computed, nextTick, ref, watch } from 'vue';

import { AiSessionSourceTypeEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { isOpenableUrl } from '@vben/utils';

import { Button, RadioButton, RadioGroup } from 'antdv-next';

import { getSessionKnowledgeLabel } from '#/views/ai1/utils/format';
import { getSessionWebPages } from '#/views/ai1/utils/session';

/** AI 会话的来源栏：展示单条助手消息的网页、知识引用；整个会话共用一个，窄屏时叠在会话上方 */
defineOptions({ name: 'AiSessionMessageSources' });

const props = defineProps<{
  message?: AiSessionMessageItem; // 查看来源的消息，为空时不展示
}>();

const emit = defineEmits<{
  close: []; // 关闭
}>();

const type = defineModel<string>('type', { required: true }); // 来源类型，参见 AiSessionSourceTypeEnum

/** 知识引用的文档 */
interface SourceDocument {
  key: string; // 分组标识
  name?: string; // 文档名称
  chunks: AiSessionMessageApi.SessionMessageChunk[]; // 命中的分段，保持原顺序
}

/** 知识引用的知识库 */
interface SourceKnowledge {
  key: string; // 分组标识
  id?: number; // 知识库编号，老记录可能为空
  documents: SourceDocument[]; // 引用的文档
}

const rootRef = ref<HTMLElement>(); // 来源栏
const webPages = computed(() =>
  getSessionWebPages(props.message?.webSearchPages),
); // 去重后的网页
const chunkCount = computed(() => props.message?.chunks?.length || 0); // 知识引用条数
const webLabel = computed(() =>
  webPages.value.length > 0 ? `${webPages.value.length} 个网页` : '',
); // 网页标签：与消息下方的来源入口同一口径
const knowledgeLabel = computed(() =>
  getSessionKnowledgeLabel(props.message?.chunks),
); // 知识引用标签

/** 网页的可点击地址：只有 http(s) 地址才生成链接 */
function getWebPageHref(page: AiSessionMessageApi.SessionMessageWebPage) {
  const url = (page.url || '').trim();
  return /^https?:\/\//i.test(url) && isOpenableUrl(url) ? url : undefined;
}

/** 知识引用分组：按知识库、文档聚合；缺知识库编号的引用归入同一组，缺文档编号时按文档名称聚合 */
const knowledgeGroups = computed(() => {
  const knowledgeMap = new Map<string, SourceKnowledge>();
  const documentMap = new Map<string, SourceDocument>();
  (props.message?.chunks || []).forEach((chunk) => {
    const hasKnowledgeId =
      chunk.knowledgeId !== null && chunk.knowledgeId !== undefined;
    const knowledgeKey = hasKnowledgeId ? `id:${chunk.knowledgeId}` : 'none';
    let knowledge = knowledgeMap.get(knowledgeKey);
    if (!knowledge) {
      knowledge = {
        key: knowledgeKey,
        id: hasKnowledgeId ? chunk.knowledgeId : undefined,
        documents: [],
      };
      knowledgeMap.set(knowledgeKey, knowledge);
    }
    const hasDocumentId =
      chunk.documentId !== null && chunk.documentId !== undefined;
    const documentKey =
      knowledgeKey +
      (hasDocumentId
        ? `|id:${chunk.documentId}`
        : `|name:${chunk.documentName || ''}`);
    let doc = documentMap.get(documentKey);
    if (!doc) {
      doc = { key: documentKey, name: chunk.documentName, chunks: [] };
      documentMap.set(documentKey, doc);
      knowledge.documents.push(doc);
    }
    doc.chunks.push(chunk);
  });
  return [...knowledgeMap.values()];
});

/** 实际展示的来源类型：所选类型没有数据时，展示另一类 */
const activeType = computed<string>(() => {
  if (type.value === AiSessionSourceTypeEnum.WEB) {
    return webPages.value.length > 0 || chunkCount.value === 0
      ? AiSessionSourceTypeEnum.WEB
      : AiSessionSourceTypeEnum.KNOWLEDGE;
  }
  return chunkCount.value > 0 || webPages.value.length === 0
    ? AiSessionSourceTypeEnum.KNOWLEDGE
    : AiSessionSourceTypeEnum.WEB;
});

/** 打开或切换消息时聚焦来源栏：便于键盘关闭、读屏定位 */
watch(
  () => props.message,
  async (value) => {
    if (value) {
      await nextTick();
      rootRef.value?.focus({ preventScroll: true });
    }
  },
);
</script>

<template>
  <aside
    v-if="message"
    ref="rootRef"
    tabindex="-1"
    aria-label="消息来源"
    class="session-sources"
    @keydown.esc.stop="emit('close')"
  >
    <!-- 标题：两类来源都有时可切换 -->
    <div
      class="flex h-[52px] flex-shrink-0 items-center gap-2 border-b border-border pl-4 pr-2"
    >
      <RadioGroup
        v-if="webPages.length > 0 && chunkCount > 0"
        :value="activeType"
        size="small"
        button-style="solid"
        @update:value="(value) => (type = value as string)"
      >
        <RadioButton value="web">{{ webLabel }}</RadioButton>
        <RadioButton value="knowledge">{{ knowledgeLabel }}</RadioButton>
      </RadioGroup>
      <span v-else class="text-sm font-semibold">
        {{
          (activeType === AiSessionSourceTypeEnum.WEB
            ? webLabel
            : knowledgeLabel) || '来源'
        }}
      </span>
      <Button
        type="text"
        shape="circle"
        class="!ml-auto flex items-center justify-center"
        title="关闭来源栏"
        aria-label="关闭来源栏"
        @click="emit('close')"
      >
        <IconifyIcon icon="lucide:x" class="size-4" />
      </Button>
    </div>

    <!-- 内容：独立滚动 -->
    <div class="min-h-0 flex-1 overflow-y-auto px-4 py-1">
      <!-- 网页：标题、站点与原链接、摘要 -->
      <ol
        v-if="activeType === AiSessionSourceTypeEnum.WEB && webPages.length > 0"
        class="m-0 list-none p-0"
      >
        <li
          v-for="(page, index) in webPages"
          :key="index"
          class="flex gap-2 border-b border-border py-2.5 last:border-b-0"
        >
          <span
            class="w-4 flex-shrink-0 text-right text-xs leading-5 text-muted-foreground"
          >
            {{ index + 1 }}
          </span>
          <div class="min-w-0 flex-1">
            <!-- 标题：只有 http(s) 地址才可点击 -->
            <component
              :is="getWebPageHref(page) ? 'a' : 'span'"
              :href="getWebPageHref(page)"
              target="_blank"
              rel="noopener noreferrer"
              class="line-clamp-2 break-words text-[13px] font-medium leading-5 no-underline"
              :class="
                getWebPageHref(page) ? 'text-primary hover:underline' : ''
              "
              :title="page.title"
            >
              {{ page.title || page.name || page.url || '未命名网页' }}
            </component>
            <div
              v-if="(page.title && page.name) || page.url"
              class="truncate text-xs leading-[18px] text-muted-foreground"
              :title="page.url"
            >
              <template v-if="page.title && page.name">
                {{ page.name }}<template v-if="page.url"> · </template>
              </template>
              {{ page.url }}
            </div>
            <div
              v-if="page.summary || page.snippet"
              class="mt-1 line-clamp-6 break-words text-xs leading-[1.6] text-muted-foreground"
            >
              {{ page.summary || page.snippet }}
            </div>
          </div>
        </li>
      </ol>

      <!-- 知识引用：知识库 > 文档 > 分段，文档为阅读重点 -->
      <template
        v-else-if="
          activeType === AiSessionSourceTypeEnum.KNOWLEDGE && chunkCount > 0
        "
      >
        <section
          v-for="knowledge in knowledgeGroups"
          :key="knowledge.key"
          class="py-2"
        >
          <!-- 知识库：没有名称时只作为次要的分组信息 -->
          <div
            v-if="knowledge.id !== undefined || knowledgeGroups.length > 1"
            class="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground"
          >
            <IconifyIcon icon="lucide:library" class="size-3.5 flex-shrink-0" />
            <span>
              {{
                knowledge.id === undefined
                  ? '未标注知识库'
                  : `知识库 #${knowledge.id}`
              }}
            </span>
            <span class="opacity-70">
              {{ knowledge.documents.length }} 篇文档
            </span>
          </div>
          <div
            v-for="doc in knowledge.documents"
            :key="doc.key"
            class="mb-2 rounded-lg border border-border last:mb-0"
          >
            <div
              class="flex items-start gap-1.5 rounded-t-lg bg-accent px-3 py-2"
            >
              <IconifyIcon
                icon="lucide:file-text"
                class="mt-[3px] size-3.5 flex-shrink-0 text-muted-foreground"
              />
              <span
                class="min-w-0 flex-1 break-words text-[13px] font-semibold leading-5"
              >
                {{ doc.name || '未命名文档' }}
              </span>
              <span
                class="flex-shrink-0 text-xs leading-5 text-muted-foreground"
              >
                {{ doc.chunks.length }} 个分段
              </span>
            </div>
            <div
              v-for="(chunk, index) in doc.chunks"
              :key="index"
              class="border-t border-border px-3 py-2"
            >
              <div class="mb-0.5 text-xs text-muted-foreground">
                分段{{
                  chunk.id === null || chunk.id === undefined
                    ? ` ${index + 1}`
                    : ` #${chunk.id}`
                }}
              </div>
              <div
                class="whitespace-pre-wrap break-words text-[13px] leading-[1.7] text-foreground/80"
                v-text="chunk.content"
              ></div>
            </div>
          </div>
        </section>
      </template>

      <div v-else class="py-8 text-center text-[13px] text-muted-foreground">
        暂无来源
      </div>
    </div>
  </aside>
</template>

<style scoped>
/* 桌面：与会话并排，正文保持可读 */
.session-sources {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  width: 360px;
  min-height: 0;
  outline: none;
  background: hsl(var(--card));
  border-left: 1px solid hsl(var(--border));
}

/* 窄屏：叠在会话上方 */
@media (width <= 1200px) {
  .session-sources {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    width: min(100%, 380px);
    box-shadow: -4px 0 16px rgb(0 0 0 / 12%);
  }
}
</style>
