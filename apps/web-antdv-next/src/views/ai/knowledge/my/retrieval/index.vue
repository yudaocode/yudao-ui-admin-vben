<!-- 知识库召回测试页：从知识库列表行操作进入 -->
<script lang="ts" setup>
import type {
  AiKnowledgeRespVO,
  AiKnowledgeSearchConfig,
} from '#/api/ai/knowledge';
import type {
  AiKnowledgeChunkSearchReqVO,
  AiKnowledgeChunkSearchRespVO,
} from '#/api/ai/knowledge/chunk';
import type { AiModelRespVO } from '#/api/ai/model';

import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import {
  AiModelTypeEnum,
  DICT_TYPE,
  KnowledgeRetrievalModeEnum,
} from '@vben/constants';
import { getDictLabel, getIntDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { formatMsDuration, parseId } from '@vben/utils';

import {
  Alert,
  Button,
  Card,
  Divider,
  Empty,
  Form,
  FormItem,
  Image,
  ImagePreviewGroup,
  InputNumber,
  message,
  Select,
  Tag,
  TextArea,
} from 'antdv-next';

import { getKnowledge, updateKnowledgeSearchConfig } from '#/api/ai/knowledge';
import {
  searchKnowledgeChunk,
  searchKnowledgeChunkForCompare,
} from '#/api/ai/knowledge/chunk';
import { getSimpleModelList } from '#/api/ai/model';
import { DictTag } from '#/components/dict-tag';
import { getDefaultSearchConfig } from '#/views/ai/utils';

type SearchItem = AiKnowledgeChunkSearchRespVO['list'][number]; // 召回命中结果

defineOptions({ name: 'KnowledgeRetrieval' });

type SearchConfigKey = keyof AiKnowledgeSearchConfig;

const route = useRoute();
const router = useRouter();

const knowledgeId = ref<number>();
const knowledge = ref<AiKnowledgeRespVO>();
const rerankModelList = ref<AiModelRespVO[]>([]);
const loading = ref(false);
const saving = ref(false);
const searched = ref(false);
const resp = ref<AiKnowledgeChunkSearchRespVO>();
const queryContent = ref('');
const rerankModelId = ref<number>();
const expanded = reactive<Record<number, boolean>>({});
const overrides = reactive<Record<SearchConfigKey, number | undefined>>({
  topK: undefined,
  similarityThreshold: undefined,
  neighborChunkCount: undefined,
  recallCandidateCount: undefined,
  fusionStrategy: undefined,
  rrfK: undefined,
  denseWeight: undefined,
  rerankCandidateCount: undefined,
}); // 本次参数覆盖：全部可空，空表示沿用库配置

const fusionStrategyOptions = getIntDictOptions(
  DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY,
);

const libConfig = computed<AiKnowledgeSearchConfig>(() => {
  const config = knowledge.value?.searchConfig || {};
  return {
    ...getDefaultSearchConfig(),
    ...config,
    recallCandidateCount: config.recallCandidateCount,
    rerankCandidateCount: config.rerankCandidateCount,
  };
}); // 库配置：只用于展示与 placeholder，未配置的字段按默认值展示；召回、重排候选数为空时由后端按 Top K 推导，不套用默认值
const results = computed<SearchItem[]>(() => resp.value?.list || []);
const modeLabel = computed(() =>
  getDictLabel(
    DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE,
    knowledge.value?.retrievalMode,
  ),
);
const stageCosts = computed(() => {
  const cost: Record<string, number | undefined> =
    resp.value?.diagnostics?.costMs || {};
  const names: Record<string, string> = {
    embeddingAndVector: '向量化与向量检索',
    keyword: '全文检索',
    fusion: '融合',
    rerank: '重排',
    neighbor: '相邻上下文',
    total: '总计',
  };
  const data: Record<string, number> = {};
  Object.entries(cost).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      data[names[key] || key] = value;
    }
  });
  return data;
});

/** 仅保留有值的覆盖项 */
function getEffectiveOverrides(): AiKnowledgeSearchConfig {
  const data: Record<string, number> = {};
  Object.entries(overrides).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      data[key] = value;
    }
  });
  return data as AiKnowledgeSearchConfig;
}
const hasOverrides = computed(
  () =>
    Object.keys(getEffectiveOverrides()).length > 0 || !!rerankModelId.value,
);

/** 格式化分数 */
function fmt(score?: number) {
  return score === undefined || score === null ? '-' : score.toFixed(4);
}

/** 输入框的 placeholder：库配置值 */
function placeholderOf(key: SearchConfigKey) {
  return String(libConfig.value[key] ?? '');
}

/** 调用召回测试接口 */
async function getRetrievalResult() {
  if (!queryContent.value) {
    message.warning('请输入测试问题');
    return;
  }
  loading.value = true;
  resp.value = undefined;
  try {
    resp.value = await searchKnowledgeChunk({
      knowledgeId: knowledgeId.value!,
      content: queryContent.value,
      searchConfig: getEffectiveOverrides(),
      rerankModelId: rerankModelId.value,
    });
    searched.value = true;
  } catch (error) {
    console.error(error);
  } finally {
    loading.value = false;
  }
}

// ========== 向量 vs 混合对比 ==========

/** 对比的一列：未运行 / 检索中 / 失败 / 完成（完成后再区分无命中、已降级、有结果） */
interface CompareColumn {
  status: 'done' | 'error' | 'idle' | 'loading';
  resp?: AiKnowledgeChunkSearchRespVO;
  error?: string;
}
type CompareMode = 'HYBRID' | 'VECTOR';
const compareVisible = ref(false);
const comparing = ref(false);
const compareQuery = ref('');
const compare = reactive<Record<CompareMode, CompareColumn>>({
  VECTOR: { status: 'idle' },
  HYBRID: { status: 'idle' },
});

/** 对比模式的召回结果 */
function compareList(mode: CompareMode) {
  return compare[mode].resp?.list || [];
}

/** 是否同时被向量、混合检索召回 */
function inBothCompareLists(chunkId: number) {
  return (
    compareList('VECTOR').some((item) => item.chunkId === chunkId) &&
    compareList('HYBRID').some((item) => item.chunkId === chunkId)
  );
}

/** 每列的状态标签 */
function getCompareState(column: CompareColumn): {
  color: string;
  text: string;
} {
  if (column.status === 'idle') {
    return {
      text: '未运行',
      color: 'default',
    };
  }
  if (column.status === 'loading') {
    return {
      text: '检索中',
      color: 'default',
    };
  }
  if (column.status === 'error') {
    return {
      text: '失败',
      color: 'error',
    };
  }
  const count = column.resp?.list?.length || 0;
  if (column.resp?.degraded) {
    return {
      text: `已降级 · ${count} 条`,
      color: 'warning',
    };
  }
  if (count === 0) {
    return {
      text: '无命中',
      color: 'default',
    };
  }
  return { text: `${count} 条`, color: 'success' };
}
const compareColumns = computed(() =>
  (
    [
      { mode: KnowledgeRetrievalModeEnum.VECTOR, label: '向量检索' },
      { mode: KnowledgeRetrievalModeEnum.HYBRID, label: '混合检索' },
    ] as { label: string; mode: CompareMode }[]
  ).map((column) => ({
    ...column,
    state: getCompareState(compare[column.mode]),
  })),
);

/** 同一问题、同一组参数并行检索两次，只有检索方式不同；检索方式只随本次请求发送 */
async function handleCompare() {
  if (!queryContent.value) {
    message.warning('请输入测试问题');
    return;
  }
  compareVisible.value = true;
  comparing.value = true;
  compareQuery.value = queryContent.value;
  const req: AiKnowledgeChunkSearchReqVO = {
    knowledgeId: knowledgeId.value!,
    content: queryContent.value,
    searchConfig: getEffectiveOverrides(),
    rerankModelId: rerankModelId.value,
  };
  try {
    await Promise.all(
      (Object.keys(compare) as CompareMode[]).map(async (mode) => {
        const column = compare[mode];
        column.status = 'loading';
        column.resp = undefined;
        column.error = undefined;
        try {
          const result = await searchKnowledgeChunkForCompare({
            ...req,
            retrievalMode: mode,
          });
          if ('failed' in result) {
            column.status = 'error';
            column.error = result.msg;
          } else {
            column.status = 'done';
            column.resp = result;
          }
        } catch (error) {
          column.status = 'error';
          column.error =
            error instanceof Error ? error.message : '请求失败，请稍后重试';
        }
      }),
    );
  } finally {
    comparing.value = false;
  }
}

/** 保存为库配置：searchConfig 由后端与库配置逐字段合并；不改重排模型时沿用库的重排模型 */
async function handleSaveConfig() {
  try {
    await confirm('确认把本次测试参数保存为知识库配置吗？');
  } catch {
    return;
  }
  saving.value = true;
  try {
    await updateKnowledgeSearchConfig({
      id: knowledgeId.value!,
      searchConfig: getEffectiveOverrides(),
      rerankModelId:
        rerankModelId.value ?? knowledge.value?.rerankModelId ?? null,
    });
    message.success('已保存为库配置');
    await loadKnowledge();
    (Object.keys(overrides) as SearchConfigKey[]).forEach((key) => {
      overrides[key] = undefined;
    });
    rerankModelId.value = undefined;
  } finally {
    saving.value = false;
  }
}

/** 文档名、分段号、页码、章节跳到分段页，按 documentId、chunkId 定位 */
function goChunk(item: SearchItem) {
  router.push({
    name: 'AiKnowledgeChunk',
    query: { documentId: item.documentId, chunkId: item.chunkId },
  });
}

/** 加载知识库 */
async function loadKnowledge() {
  knowledge.value = await getKnowledge(knowledgeId.value!);
}

/** 初始化 */
onMounted(async () => {
  // 如果知识库 ID 不存在，显示错误提示并关闭页面
  knowledgeId.value = parseId(route.query.knowledgeId);
  if (!knowledgeId.value) {
    message.error('知识库 ID 不存在，无法进行召回测试');
    router.back();
    return;
  }
  rerankModelList.value = await getSimpleModelList(AiModelTypeEnum.RERANK);
  await loadKnowledge();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
    </template>
    <div class="flex w-full gap-4">
      <!-- 左栏：当前配置与本次测试参数 -->
      <Card class="w-[360px] min-w-[320px] flex-shrink-0">
        <div class="mb-3">
          <h3 class="m-0 mb-1 text-base font-semibold">召回测试</h3>
          <div class="text-sm text-gray-500">{{ knowledge?.name }}</div>
        </div>

        <!-- 当前库配置（只读） -->
        <div
          class="mb-3 rounded bg-gray-50 p-2.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300"
        >
          <div>
            当前配置：{{ modeLabel }} · Top K {{ libConfig.topK }} · 阈值
            {{ libConfig.similarityThreshold }} · 相邻
            {{ libConfig.neighborChunkCount ?? 0 }}
          </div>
          <div
            v-if="
              knowledge?.retrievalMode === KnowledgeRetrievalModeEnum.HYBRID
            "
            class="mt-0.5"
          >
            融合
            {{
              getDictLabel(
                DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY,
                libConfig.fusionStrategy,
              )
            }}
            · 候选 {{ libConfig.recallCandidateCount }}
          </div>
        </div>

        <div class="mb-2.5">
          <TextArea
            v-model:value="queryContent"
            :rows="5"
            :maxlength="200"
            placeholder="请输入测试问题"
          />
        </div>

        <div class="mb-1.5 text-[13px] font-bold">
          本次测试参数（留空表示沿用库配置）
        </div>
        <Form :label-col="{ style: { width: '110px' } }">
          <FormItem label="Top K">
            <InputNumber
              v-model:value="overrides.topK"
              class="!w-full"
              :min="1"
              :max="100"
              :placeholder="placeholderOf('topK')"
            />
          </FormItem>
          <FormItem label="相似度阈值">
            <InputNumber
              v-model:value="overrides.similarityThreshold"
              class="!w-full"
              :min="0"
              :max="1"
              :step="0.05"
              :precision="2"
              :placeholder="placeholderOf('similarityThreshold')"
            />
          </FormItem>
          <FormItem label="相邻上下文段数">
            <InputNumber
              v-model:value="overrides.neighborChunkCount"
              class="!w-full"
              :min="0"
              :max="3"
              :placeholder="placeholderOf('neighborChunkCount')"
            />
          </FormItem>
          <FormItem label="重排模型">
            <Select
              v-model:value="rerankModelId"
              :options="rerankModelList"
              :field-names="{ label: 'name', value: 'id' }"
              allow-clear
              placeholder="沿用库配置"
              class="w-full"
            />
          </FormItem>
          <FormItem label="召回候选上限">
            <InputNumber
              v-model:value="overrides.recallCandidateCount"
              class="!w-full"
              :min="1"
              :max="500"
              :placeholder="placeholderOf('recallCandidateCount')"
            />
          </FormItem>
          <FormItem label="融合策略">
            <Select
              v-model:value="overrides.fusionStrategy"
              :options="fusionStrategyOptions"
              allow-clear
              placeholder="沿用库配置"
              class="w-full"
            />
          </FormItem>
          <FormItem label="RRF K">
            <InputNumber
              v-model:value="overrides.rrfK"
              class="!w-full"
              :min="1"
              :max="200"
              :placeholder="placeholderOf('rrfK')"
            />
          </FormItem>
          <FormItem label="向量权重">
            <InputNumber
              v-model:value="overrides.denseWeight"
              class="!w-full"
              :min="0"
              :max="1"
              :step="0.1"
              :precision="2"
              :placeholder="placeholderOf('denseWeight')"
            />
          </FormItem>
          <FormItem label="重排候选数">
            <InputNumber
              v-model:value="overrides.rerankCandidateCount"
              class="!w-full"
              :min="1"
              :max="200"
              :placeholder="placeholderOf('rerankCandidateCount')"
            />
          </FormItem>
        </Form>
        <div class="flex justify-between">
          <Button
            :disabled="!hasOverrides"
            :loading="saving"
            @click="handleSaveConfig"
          >
            保存为库配置
          </Button>
          <Button type="primary" :loading="loading" @click="getRetrievalResult">
            {{ searched ? '重新测试' : '开始测试' }}
          </Button>
        </div>
        <Divider class="!my-3" />
        <Button block :loading="comparing" @click="handleCompare">
          向量 vs 混合对比
        </Button>
        <div class="mt-1 text-xs text-gray-400">
          同一问题、同一组参数分别按向量、混合检索；检索方式只作用于本次请求，不修改库配置
        </div>
      </Card>

      <!-- 右栏：结果 -->
      <Card class="min-w-[300px] flex-1">
        <!-- 向量 vs 混合对比 -->
        <div v-if="compareVisible" class="mb-4">
          <div class="mb-2 flex items-center">
            <span class="font-bold">向量 vs 混合对比</span>
            <span class="ml-2 text-xs text-gray-400">
              「{{ compareQuery }}」
            </span>
            <Button
              type="link"
              size="small"
              class="ml-auto text-gray-500"
              @click="compareVisible = false"
            >
              关闭对比
            </Button>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div
              v-for="column in compareColumns"
              :key="column.mode"
              class="min-w-0 rounded border border-solid border-gray-200 p-2.5 dark:border-gray-700"
            >
              <div class="mb-2 flex items-center gap-1.5">
                <span class="font-bold">{{ column.label }}</span>
                <Tag :color="column.state.color">{{ column.state.text }}</Tag>
                <span
                  v-if="
                    compare[column.mode].resp?.diagnostics?.costMs?.total !==
                      undefined &&
                    compare[column.mode].resp?.diagnostics?.costMs?.total !==
                      null
                  "
                  class="ml-auto text-xs text-gray-400"
                >
                  {{
                    formatMsDuration(
                      compare[column.mode].resp?.diagnostics?.costMs?.total,
                    )
                  }}
                </span>
              </div>
              <Alert
                v-if="compare[column.mode].status === 'error'"
                type="error"
                :title="compare[column.mode].error"
              />
              <Alert
                v-else-if="compare[column.mode].resp?.degraded"
                type="warning"
                class="mb-2"
              >
                <template #title>
                  <div
                    v-for="(reason, index) in compare[column.mode].resp
                      ?.degradeReasons"
                    :key="index"
                  >
                    {{ reason }}
                  </div>
                </template>
              </Alert>
              <div
                v-if="
                  compare[column.mode].status === 'done' &&
                  compareList(column.mode).length === 0
                "
                class="py-3 text-center text-xs text-gray-400"
              >
                没有命中：可调低相似度阈值或加大 Top K
              </div>
              <div
                v-for="(item, index) in compareList(column.mode)"
                :key="item.chunkId"
                class="mb-2 rounded bg-gray-50 p-2 text-xs dark:bg-gray-800"
              >
                <div
                  class="mb-1 flex flex-wrap items-center gap-1 text-gray-500"
                >
                  <span class="font-bold text-gray-700 dark:text-gray-200">
                    #{{ index + 1 }}
                  </span>
                  <a class="cursor-pointer text-primary" @click="goChunk(item)">
                    {{ item.documentName || '未知文档'
                    }}{{
                      item.sort !== undefined && item.sort !== null
                        ? ` · 分段 #${item.sort}`
                        : ''
                    }}
                  </a>
                  <Tag v-if="inBothCompareLists(item.chunkId)" color="success">
                    两边都命中
                  </Tag>
                  <span class="ml-auto">{{ fmt(item.score) }}</span>
                </div>
                <div class="line-clamp-3 whitespace-pre-wrap">
                  {{ item.content }}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 各阶段条数与耗时 -->
        <div v-if="resp?.diagnostics" class="mb-3 flex flex-wrap gap-2">
          <Tag>向量 {{ resp.diagnostics.vectorCount ?? 0 }} 条</Tag>
          <Tag>关键词 {{ resp.diagnostics.keywordCount ?? 0 }} 条</Tag>
          <Tag>融合 {{ resp.diagnostics.fusedCount ?? 0 }} 条</Tag>
          <Tag>重排 {{ resp.diagnostics.rerankCount ?? 0 }} 条</Tag>
          <Tag v-for="(cost, name) in stageCosts" :key="name" color="success">
            {{ name }} {{ formatMsDuration(cost) }}
          </Tag>
        </div>
        <Alert
          v-if="resp?.degraded"
          type="warning"
          show-icon
          class="mb-3"
          title="已降级"
        >
          <template #description>
            <div v-for="(reason, index) in resp.degradeReasons" :key="index">
              {{ reason }}
            </div>
          </template>
        </Alert>

        <Empty v-if="loading" description="正在检索中..." />
        <div v-else-if="results.length > 0" class="mb-4 font-bold">
          {{ results.length }} 个召回段落
        </div>
        <Empty
          v-else-if="searched"
          description="没有命中：可在本次测试参数里调低相似度阈值，或加大 Top K"
        />
        <Empty v-else description="暂无召回结果" />

        <div
          v-for="item in results"
          :key="item.chunkId"
          class="mb-5 rounded border border-solid border-gray-200 p-4 dark:border-gray-700"
        >
          <div class="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
            <DictTag
              :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE"
              :value="item.source"
            />
            <Tag
              v-if="item.vectorScore !== undefined && item.vectorScore !== null"
            >
              向量 {{ fmt(item.vectorScore) }}
            </Tag>
            <Tag
              v-if="
                item.keywordScore !== undefined && item.keywordScore !== null
              "
            >
              关键词 {{ fmt(item.keywordScore) }}
            </Tag>
            <Tag
              v-if="item.fusedScore !== undefined && item.fusedScore !== null"
              color="success"
            >
              融合 {{ fmt(item.fusedScore) }}
            </Tag>
            <Tag
              v-if="item.rerankScore !== undefined && item.rerankScore !== null"
              color="error"
            >
              重排 {{ fmt(item.rerankScore) }}
            </Tag>
            <span class="ml-auto text-gray-400">
              {{ item.contentLength }} 字符 · {{ item.tokens }} Token
            </span>
          </div>

          <!-- 相邻上下文：前 -->
          <template
            v-if="expanded[item.chunkId] && item.neighborBefore?.length"
          >
            <div class="mb-1 text-xs text-gray-500">相邻上下文（前）</div>
            <div
              v-for="neighbor in item.neighborBefore"
              :key="neighbor.chunkId"
              class="mb-1 whitespace-pre-wrap rounded border border-dashed border-gray-200 p-2 text-xs text-gray-600 dark:border-gray-700 dark:text-gray-300"
            >
              <span
                v-if="neighbor.sort !== undefined && neighbor.sort !== null"
                class="mr-1 text-gray-400"
              >
                #{{ neighbor.sort }}
              </span>
              {{ neighbor.content }}
            </div>
          </template>

          <div class="mb-1 text-xs text-gray-500">命中分段</div>
          <div
            class="mb-2.5 overflow-hidden whitespace-pre-wrap rounded bg-gray-50 p-2.5 text-[13px] dark:bg-gray-800"
            :class="{ 'line-clamp-3': !expanded[item.chunkId] }"
          >
            {{ item.content }}
          </div>

          <!-- 相邻上下文：后 -->
          <template v-if="expanded[item.chunkId] && item.neighborAfter?.length">
            <div class="mb-1 text-xs text-gray-500">相邻上下文（后）</div>
            <div
              v-for="neighbor in item.neighborAfter"
              :key="neighbor.chunkId"
              class="mb-1 whitespace-pre-wrap rounded border border-dashed border-gray-200 p-2 text-xs text-gray-600 dark:border-gray-700 dark:text-gray-300"
            >
              <span
                v-if="neighbor.sort !== undefined && neighbor.sort !== null"
                class="mr-1 text-gray-400"
              >
                #{{ neighbor.sort }}
              </span>
              {{ neighbor.content }}
            </div>
          </template>

          <!-- 图片文字证据与原图 -->
          <ImagePreviewGroup v-if="item.images?.length">
            <div class="my-2.5 flex flex-wrap gap-2.5">
              <div
                v-for="img in item.images"
                :key="img.id"
                class="w-[150px] text-xs"
              >
                <Image
                  :src="img.url"
                  :width="150"
                  :height="90"
                  class="rounded object-cover"
                />
                <div>
                  <Tag color="success" class="mt-1">直接命中</Tag>
                </div>
                <div v-if="img.figureNo || img.figureTitle" class="truncate">
                  {{
                    [img.figureNo, img.figureTitle].filter(Boolean).join(' ')
                  }}
                </div>
                <div v-if="img.sectionTitle" class="truncate">
                  <a class="cursor-pointer text-primary" @click="goChunk(item)">
                    {{ img.sectionTitle }}
                  </a>
                </div>
                <div v-if="img.pageNo">
                  <a class="cursor-pointer text-primary" @click="goChunk(item)">
                    第 {{ img.pageNo }} 页
                  </a>
                </div>
                <div v-if="img.caption" class="line-clamp-2 text-gray-500">
                  {{ img.caption }}
                </div>
                <div v-if="img.ocrText" class="line-clamp-2 text-gray-500">
                  OCR：{{ img.ocrText }}
                </div>
              </div>
            </div>
          </ImagePreviewGroup>

          <div class="flex items-center justify-between">
            <div class="flex items-center text-[13px] text-gray-500">
              <IconifyIcon icon="lucide:file-text" class="mr-1" />
              <a class="cursor-pointer text-primary" @click="goChunk(item)">
                {{ item.documentName || '未知文档' }}
              </a>
              <span
                v-if="item.sort !== undefined && item.sort !== null"
                class="ml-2"
              >
                ·
                <a class="cursor-pointer text-primary" @click="goChunk(item)">
                  分段 #{{ item.sort }}
                </a>
              </span>
            </div>
            <Button
              size="small"
              @click="expanded[item.chunkId] = !expanded[item.chunkId]"
            >
              {{ expanded[item.chunkId] ? '收起' : '展开' }}
              <IconifyIcon
                :icon="
                  expanded[item.chunkId]
                    ? 'lucide:chevron-up'
                    : 'lucide:chevron-down'
                "
                class="ml-1 inline-block"
              />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  </Page>
</template>
