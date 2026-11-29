<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus';

import type { PropType } from 'vue';

import type { AiKnowledgeApi } from '#/api/ai1/knowledge';
import type { AiKnowledgeDocumentApi } from '#/api/ai1/knowledge/document';
import type { AiModelApi } from '#/api/ai1/model';

import {
  computed,
  getCurrentInstance,
  inject,
  onMounted,
  ref,
  watch,
} from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { AiModelTypeEnum, DICT_TYPE } from '@vben/constants';
import { getDictLabel, getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import {
  ElAlert,
  ElButton,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElInputNumber,
  ElMessage,
  ElOption,
  ElRadioButton,
  ElRadioGroup,
  ElSelect,
  ElTable,
  ElTableColumn,
  ElTag,
  ElTooltip,
} from 'element-plus';

import { estimateSplitCalls, splitContent } from '#/api/ai1/knowledge/chunk';
import {
  createKnowledgeDocumentList,
  previewKnowledgeDocumentImport,
  rechunkKnowledgeDocument,
  updateKnowledgeDocument,
} from '#/api/ai1/knowledge/document';
import { getModelSimpleList } from '#/api/ai1/model';

import {
  getDefaultParseConfig,
  KnowledgeChunkStrategyEnum,
  KnowledgeDelimiterPresets,
  KnowledgeImportResultEnum,
  KnowledgeImportResultOptions,
  KnowledgeParseEngineEnum,
  KnowledgeRegexPresets,
} from '../../../../constants';

const props = defineProps({
  modelValue: {
    type: Object as PropType<any>,
    required: true,
  },
  knowledge: {
    type: Object as PropType<AiKnowledgeApi.Knowledge>,
    default: undefined,
  },
});

const emit = defineEmits(['update:modelValue']);

const parent = inject('parent', null) as any; // 获取父组件实例

const modelData = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
}); // 表单数据

const splitLoading = ref(false); // 分段加载状态
const currentFile = ref<any>(null); // 当前选中的文件
const submitLoading = ref(false); // 提交按钮加载状态
const ruleFormRef = ref<FormInstance>();
const chatModelList = ref<AiModelApi.Model[]>([]); // 智能分段模型
const previewList = ref<
  AiKnowledgeDocumentApi.KnowledgeDocumentImportPreviewItem[]
>([]); // 最近一次导入预览的结果，与 modelData.list 顺序一一对应
const previewChanged = ref(false); // 是否因提交时结果变化而重新预览

const ruleRules: FormRules = {
  chunkMaxTokens: [
    { required: true, message: '请输入 Token 上限', trigger: 'change' },
  ],
  delimiter: [{ required: true, message: '请输入分隔符', trigger: 'blur' }],
  chunkRegex: [
    { required: true, message: '请输入正则表达式', trigger: 'blur' },
    { max: 200, message: '正则表达式最长 200 字符', trigger: 'blur' },
  ],
  chunkModelId: [
    { required: true, message: '请选择分段模型', trigger: 'change' },
  ],
  chunkOverlapTokens: [
    {
      // 与后端一致：0 ≤ 分段重叠 < Token 上限
      validator: (_rule: any, value: any, callback: any) => {
        if (
          value !== null &&
          value !== undefined &&
          value !== '' &&
          value >= Number(modelData.value.chunkMaxTokens)
        ) {
          callback(new Error('分段重叠必须小于 Token 上限'));
          return;
        }
        callback();
      },
      trigger: 'change',
    },
  ],
};

const chunkStrategyOptions = getDictOptions(
  DICT_TYPE.AI_KNOWLEDGE_CHUNK_STRATEGY,
  'number',
);

/** 解析设置只读摘要：未配置的字段按默认值展示，与后端缺省一致 */
const parseSummary = computed(() => {
  const config = {
    ...getDefaultParseConfig(),
    ...props.knowledge?.parseConfig,
  };
  const parts = [
    config.engine === KnowledgeParseEngineEnum.DOCLING ? 'Docling' : 'Tika',
  ];
  if (config.engine === KnowledgeParseEngineEnum.DOCLING) {
    parts.push(
      `扫描页 OCR ${config.ocrEnabled ? '开' : '关'}`,
      `表格结构识别 ${config.tableStructureEnabled ? '开' : '关'}`,
    );
  }
  parts.push(`提取图片 ${config.imageExtractEnabled ? '开' : '关'}`);
  if (config.imageExtractEnabled) {
    parts.push(`图片文字识别 ${config.imageOcrEnabled ? '开' : '关'}`);
  }
  return parts.join(' · ');
});
const parseEngineTip = computed(() =>
  (props.knowledge?.parseConfig?.engine ?? getDefaultParseConfig().engine) ===
  KnowledgeParseEngineEnum.DOCLING
    ? 'Docling：独立解析服务，可配置扫描页 OCR 与表格结构识别'
    : 'Tika：直接读取文档正文，无需独立服务；PDF 内图片可由 PDFBox 提取',
);
const dedupSummary = computed(() => {
  // 以本次预览实际使用的设置为准（进入页面后设置可能被修改）
  const config = props.knowledge?.dedupConfig;
  const preview = previewList.value[0];
  const strategy = getDictLabel(
    DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY,
    preview?.dedupStrategy ?? config?.strategy,
  );
  const action = getDictLabel(
    DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION,
    preview?.dedupAction ?? config?.action,
  );
  return `${strategy || '按内容'} + ${action || '拒绝'}`;
});
const previewCounts = computed(() => {
  const counts: Record<number, number> = {};
  previewList.value.forEach((item) => {
    counts[item.result] = (counts[item.result] || 0) + 1;
  });
  return counts;
});
const hasReject = computed(() =>
  previewList.value.some(
    (item) => item.result === KnowledgeImportResultEnum.REJECT,
  ),
);

const [PreviewModal, previewModalApi] = useVbenModal({
  title: '导入预览 · 重复文件',
  class: 'w-[760px]',
});

/** 当前分段规则 */
function getRule() {
  return {
    chunkStrategy: modelData.value.chunkStrategy,
    chunkMaxTokens: Number(modelData.value.chunkMaxTokens),
    chunkOverlapTokens: modelData.value.chunkOverlapTokens,
    delimiter:
      modelData.value.chunkStrategy === KnowledgeChunkStrategyEnum.DELIMITER
        ? modelData.value.delimiter
        : undefined,
    chunkRegex:
      modelData.value.chunkStrategy === KnowledgeChunkStrategyEnum.REGEX
        ? modelData.value.chunkRegex
        : undefined,
    chunkModelId:
      modelData.value.chunkStrategy === KnowledgeChunkStrategyEnum.SMART
        ? modelData.value.chunkModelId
        : undefined,
  };
}

/** 智能分段预计调用模型次数：只解析、不调用模型；非智能分段或失败时不展示 */
const smartEstimatedCalls = ref<number | undefined>(undefined);
async function loadSmartEstimate() {
  const file = currentFile.value;
  if (
    modelData.value.chunkStrategy !== KnowledgeChunkStrategyEnum.SMART ||
    !modelData.value.chunkModelId ||
    !file?.url
  ) {
    smartEstimatedCalls.value = undefined;
    return;
  }
  try {
    const resp = await estimateSplitCalls({
      knowledgeId: modelData.value.knowledgeId,
      url: file.url,
      ...getRule(),
    });
    smartEstimatedCalls.value = resp?.estimatedModelCalls;
  } catch {
    smartEstimatedCalls.value = undefined;
  }
}
watch(
  () => [
    modelData.value.chunkStrategy,
    modelData.value.chunkModelId,
    modelData.value.chunkMaxTokens,
    currentFile.value?.url,
  ],
  loadSmartEstimate,
);

/** 选择文件 */
async function selectFile(index: number) {
  currentFile.value = modelData.value.list[index];
  await loadSplitContent(currentFile.value);
}

/** 获取文件分段预览 */
async function loadSplitContent(file: any) {
  if (!file || !file.url) {
    ElMessage.warning('文件 URL 不存在');
    return;
  }
  try {
    await ruleFormRef.value?.validate();
  } catch {
    return;
  }
  splitLoading.value = true;
  try {
    file.chunks = await splitContent({
      knowledgeId: modelData.value.knowledgeId,
      url: file.url,
      ...getRule(),
    });
  } catch (error) {
    console.error('获取分段内容失败:', file, error);
  } finally {
    splitLoading.value = false;
  }
}

/** 处理预览分段 */
async function handleAutoSegment() {
  if (
    !currentFile.value &&
    modelData.value.list &&
    modelData.value.list.length > 0
  ) {
    currentFile.value = modelData.value.list[0];
  }
  if (!currentFile.value) {
    ElMessage.warning('请先选择文件');
    return;
  }
  await loadSplitContent(currentFile.value);
}

/** 上一步按钮处理 */
function handlePrevStep() {
  const parentEl = parent || getCurrentInstance()?.parent;
  if (parentEl && typeof parentEl.exposed?.goToPrevStep === 'function') {
    parentEl.exposed.goToPrevStep();
  }
}

/** 下一步 */
function goNext() {
  const parentEl = parent || getCurrentInstance()?.parent;
  if (parentEl && typeof parentEl.exposed?.goToNextStep === 'function') {
    parentEl.exposed.goToNextStep();
  }
}

/**
 * 提交给后端的导入文件列表
 *
 * 不直接传 modelData.list：列表项还挂着前端预览用的 chunks（分段全文），只取后端字段
 */
function getImportList() {
  return modelData.value.list.map(({ name, url, source, fileSize }: any) => ({
    name,
    url,
    source,
    fileSize,
  }));
}

/** 导入预览：结果与 modelData.list 顺序一一对应，提交时作为预期带回 */
async function loadPreview() {
  const preview = await previewKnowledgeDocumentImport({
    knowledgeId: modelData.value.knowledgeId,
    list: getImportList(),
  });
  previewList.value = preview || [];
}

/**
 * 提交新增：带上本次预览展示的去重设置、每个文件的处理结果与命中的旧文档，后端在提交时复查并核对
 *
 * 与预览不一致的文件（changed）不会导入：其余文件的结果先记下，只对变化的文件重新预览，由用户再次确认
 */
async function doCreate() {
  submitLoading.value = true;
  try {
    const resp = await createKnowledgeDocumentList({
      knowledgeId: modelData.value.knowledgeId,
      ...getRule(),
      expectedDedupStrategy: previewList.value[0]?.dedupStrategy,
      expectedDedupAction: previewList.value[0]?.dedupAction,
      list: getImportList().map((item: any, index: number) => ({
        ...item,
        expectedResult: previewList.value[index]?.result,
        expectedMatchedDocumentId: previewList.value[index]?.matchedDocumentId,
      })),
    });
    // 1. 记下已有定论的文件：已导入的不会再次提交
    const items = resp?.items || [];
    modelData.value.documentIds = [
      ...(modelData.value.documentIds || []),
      ...(resp?.ids || []),
    ];
    modelData.value.importItems = [
      ...(modelData.value.importItems || []),
      ...items.filter((item) => !item.changed),
    ];
    // 2. 没有变化：进入下一步
    if (!items.some((item) => item.changed)) {
      previewModalApi.close();
      previewChanged.value = false;
      goNext();
      return;
    }
    // 3. 有变化：待导入列表只保留变化的文件，重新预览后回到导入预览弹窗确认
    modelData.value.list = modelData.value.list.filter(
      (_: any, index: number) => items[index]?.changed,
    );
    if (!modelData.value.list.includes(currentFile.value)) {
      currentFile.value = modelData.value.list[0];
    }
    await loadPreview();
    previewChanged.value = true;
    previewModalApi.open();
  } catch (error: any) {
    console.error('保存失败:', modelData.value, error);
  } finally {
    submitLoading.value = false;
  }
}

/** 放弃结果有变化的文件：不再导入它们，查看其余文件的处理结果 */
function skipChanged() {
  modelData.value.importItems = [
    ...(modelData.value.importItems || []),
    ...modelData.value.list.map((file: any) => ({
      name: file.name,
      result: KnowledgeImportResultEnum.CONFLICT,
      message: '判重结果已变化，未重新确认，未导入',
    })),
  ];
  previewModalApi.close();
  previewChanged.value = false;
  goNext();
}

/** 移除被拒绝的重复文件（预览结果与提交列表顺序一一对应） */
function removeRejected() {
  const rejectedIndexes = new Set<number>();
  previewList.value.forEach((item, index) => {
    if (item.result === KnowledgeImportResultEnum.REJECT) {
      rejectedIndexes.add(index);
    }
  });
  emit('update:modelValue', {
    ...props.modelValue,
    list: props.modelValue.list.filter(
      (_: any, index: number) => !rejectedIndexes.has(index),
    ),
  });
  previewList.value = previewList.value.filter(
    (_, index) => !rejectedIndexes.has(index),
  );
  if (modelData.value.list.length === 0) {
    previewModalApi.close();
    ElMessage.warning('没有可导入的文件，请返回上一步重新添加');
    return;
  }
  if (
    !previewList.value.some(
      (item) => item.result !== KnowledgeImportResultEnum.IMPORT,
    )
  ) {
    previewModalApi.close();
  }
}

/** 保存操作 */
async function handleSave() {
  try {
    await ruleFormRef.value?.validate();
  } catch {
    return;
  }
  submitLoading.value = true;
  try {
    if (modelData.value.id) {
      // 修改场景：保存规则后重新分段（update 不会自动重切）
      await updateKnowledgeDocument({
        id: modelData.value.id,
        ...getRule(),
      });
      await rechunkKnowledgeDocument(modelData.value.id);
      modelData.value.documentIds = [modelData.value.id];
      goNext();
      return;
    }
    // 新增场景：先按去重配置做导入预览
    await loadPreview();
    previewChanged.value = false;
    if (
      previewList.value.some(
        (item) => item.result !== KnowledgeImportResultEnum.IMPORT,
      )
    ) {
      previewModalApi.open();
      return;
    }
    submitLoading.value = false;
    await doCreate();
  } catch (error: any) {
    console.error('保存失败:', modelData.value, error);
  } finally {
    submitLoading.value = false;
  }
}

/** 初始化 */
onMounted(async () => {
  chatModelList.value = await getModelSimpleList(AiModelTypeEnum.CHAT);
  if (
    !currentFile.value &&
    modelData.value.list &&
    modelData.value.list.length > 0
  ) {
    currentFile.value = modelData.value.list[0];
  }
  if (currentFile.value) {
    await loadSplitContent(currentFile.value);
  }
});
</script>

<template>
  <div>
    <!-- 上部：分段规则 -->
    <div class="mb-5">
      <div class="mb-3 flex items-center justify-between">
        <div class="flex items-center text-base font-bold">
          分段规则
          <ElTooltip
            content="规则随本次导入的文档逐个保存，之后可在文档列表里单独修改。"
            placement="top"
          >
            <IconifyIcon
              icon="lucide:circle-alert"
              class="ml-1 text-gray-400"
            />
          </ElTooltip>
        </div>
        <ElButton type="primary" plain size="small" @click="handleAutoSegment">
          预览分段
        </ElButton>
      </div>

      <ElForm
        ref="ruleFormRef"
        :model="modelData"
        :rules="ruleRules"
        label-width="110px"
      >
        <ElFormItem label="分段方式" prop="chunkStrategy">
          <ElRadioGroup v-model="modelData.chunkStrategy">
            <ElRadioButton
              v-for="item in chunkStrategyOptions"
              :key="String(item.value)"
              :value="item.value"
            >
              {{ item.label }}
            </ElRadioButton>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem
          v-if="
            modelData.chunkStrategy === KnowledgeChunkStrategyEnum.DELIMITER
          "
          prop="delimiter"
        >
          <template #label>
            <span class="inline-flex items-center">
              分隔符
              <ElTooltip
                content="填写一个字面分隔符，超长段继续按 Token 上限切分"
              >
                <IconifyIcon icon="lucide:circle-help" class="ml-1" />
              </ElTooltip>
            </span>
          </template>
          <ElInput
            v-model="modelData.delimiter"
            maxlength="255"
            placeholder="请输入分隔符"
          />
          <div class="mt-1">
            <ElButton
              v-for="item in KnowledgeDelimiterPresets"
              :key="item.label"
              size="small"
              @click="modelData.delimiter = item.value"
            >
              {{ item.label }}
            </ElButton>
          </div>
        </ElFormItem>
        <ElFormItem
          v-if="modelData.chunkStrategy === KnowledgeChunkStrategyEnum.REGEX"
          prop="chunkRegex"
        >
          <template #label>
            <span class="inline-flex items-center">
              正则表达式
              <ElTooltip content="RE2 语法，匹配处作为新段开头并保留匹配文字">
                <IconifyIcon icon="lucide:circle-help" class="ml-1" />
              </ElTooltip>
            </span>
          </template>
          <ElInput
            v-model="modelData.chunkRegex"
            maxlength="200"
            show-word-limit
            placeholder="请输入正则表达式"
          />
          <div class="mt-1">
            <ElButton
              v-for="item in KnowledgeRegexPresets"
              :key="item.label"
              size="small"
              @click="modelData.chunkRegex = item.value"
            >
              {{ item.label }}
            </ElButton>
          </div>
        </ElFormItem>
        <ElFormItem
          v-if="modelData.chunkStrategy === KnowledgeChunkStrategyEnum.SMART"
          prop="chunkModelId"
        >
          <template #label>
            <span class="inline-flex items-center">
              分段模型
              <ElTooltip
                content="模型只返回分段边界，正文从原文截取；失败时文档标为失败，可改用自动分段重试。"
              >
                <IconifyIcon icon="lucide:circle-help" class="ml-1" />
              </ElTooltip>
            </span>
          </template>
          <ElSelect
            v-model="modelData.chunkModelId"
            placeholder="请选择对话模型"
            class="!w-full"
          >
            <ElOption
              v-for="item in chatModelList"
              :key="item.id"
              :label="item.name"
              :value="item.id!"
            />
          </ElSelect>
          <div
            v-if="smartEstimatedCalls !== undefined"
            class="w-full text-xs text-orange-500"
          >
            预计调用模型
            {{ smartEstimatedCalls }}
            次（当前文件）。调用按所选模型计费，点击“预览分段”或重新分段会再次调用。
          </div>
        </ElFormItem>
        <ElFormItem label="Token 上限" prop="chunkMaxTokens">
          <ElInputNumber
            v-model="modelData.chunkMaxTokens"
            :min="1"
            :max="100000"
            class="!w-full"
          />
        </ElFormItem>
        <ElFormItem prop="chunkOverlapTokens">
          <template #label>
            <span class="inline-flex items-center">
              分段重叠
              <ElTooltip content="留空按切分器默认值">
                <IconifyIcon icon="lucide:circle-help" class="ml-1" />
              </ElTooltip>
            </span>
          </template>
          <ElInputNumber
            v-model="modelData.chunkOverlapTokens"
            :min="0"
            :max="Math.max(0, (modelData.chunkMaxTokens || 1) - 1)"
            placeholder="默认"
            class="!w-full"
          />
        </ElFormItem>
      </ElForm>

      <!-- 解析设置（只读） -->
      <div
        v-if="knowledge"
        class="rounded bg-gray-50 px-3 py-2 text-[13px] text-gray-600 dark:bg-gray-800 dark:text-gray-300"
      >
        解析设置（只读，来自知识库）：{{ parseSummary }}
        <ElTooltip :content="parseEngineTip" placement="top">
          <IconifyIcon
            icon="lucide:circle-help"
            class="relative top-px ml-0.5"
          />
        </ElTooltip>
      </div>
    </div>

    <!-- 下部：逐文件预览 -->
    <div class="mb-2.5">
      <div class="mb-2.5 text-base font-bold">分段预览</div>

      <!-- 文件选择器 -->
      <div class="mb-2.5">
        <ElDropdown
          v-if="modelData.list && modelData.list.length > 0"
          trigger="click"
        >
          <div class="flex cursor-pointer items-center">
            <IconifyIcon icon="lucide:file-text" class="mr-1 text-red-500" />
            <span>{{ currentFile?.name || '请选择文件' }}</span>
            <span v-if="currentFile?.chunks" class="ml-1 text-xs text-gray-500">
              ({{ currentFile.chunks.length }}个分段)
            </span>
            <IconifyIcon icon="lucide:chevron-down" class="ml-1" />
          </div>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem
                v-for="(file, index) in modelData.list"
                :key="index"
                @click="selectFile(Number(index))"
              >
                {{ file.name }}
                <span v-if="file.chunks" class="ml-1 text-xs text-gray-500">
                  ({{ file.chunks.length }}个分段)
                </span>
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <div v-else class="text-gray-400">暂无文件</div>
      </div>

      <!-- 文件内容预览 -->
      <div
        class="max-h-[500px] overflow-y-auto rounded-md bg-gray-50 p-4 dark:bg-gray-800"
      >
        <div v-if="splitLoading" class="flex items-center justify-center py-5">
          <IconifyIcon icon="lucide:loader-circle" class="animate-spin" />
          <span class="ml-2.5">正在加载分段内容...</span>
        </div>
        <template
          v-else-if="
            currentFile && currentFile.chunks && currentFile.chunks.length > 0
          "
        >
          <div
            v-for="(chunk, index) in currentFile.chunks"
            :key="index"
            class="mb-2.5"
          >
            <div class="mb-1 text-xs text-gray-500">
              分段-{{ Number(index) + 1 }} ·
              {{ chunk.contentLength || 0 }} 字符数 ·
              {{ chunk.tokens || 0 }} Token
            </div>
            <div
              class="whitespace-pre-wrap rounded-md bg-white p-2.5 dark:bg-gray-900"
            >
              {{ chunk.content }}
            </div>
          </div>
        </template>
        <ElEmpty v-else description="暂无预览内容" />
      </div>
    </div>

    <!-- 底部按钮 -->
    <div class="mt-5 flex justify-between">
      <div>
        <ElButton v-if="!modelData.id" @click="handlePrevStep">上一步</ElButton>
      </div>
      <div>
        <ElButton type="primary" :loading="submitLoading" @click="handleSave">
          保存并处理
        </ElButton>
      </div>
    </div>

    <!-- 导入预览：重复文件处理 -->
    <PreviewModal>
      <div class="mx-4">
        <ElAlert
          v-if="previewChanged"
          class="!mb-3"
          type="warning"
          :closable="false"
          show-icon
          title="提交时发现以下文件的判重结果或知识库的去重设置已变化，这些文件尚未导入。请按最新结果重新确认。"
          :description="
            modelData.documentIds?.length
              ? `其余文件已按原结果处理，其中 ${modelData.documentIds.length} 个已导入，不会重复提交。`
              : undefined
          "
        />
        <div class="mb-3 text-[13px]">
          当前去重设置：{{
            dedupSummary
          }}。每个文件的处理由知识库的冲突动作决定，如需调整请到“知识库 ›
          基本信息 › 文档上传／排重”修改。
        </div>
        <div class="mb-3">
          <ElTag
            v-for="(count, key) in previewCounts"
            :key="key"
            :type="KnowledgeImportResultOptions[Number(key)]?.type as any"
            class="mr-2"
          >
            {{ KnowledgeImportResultOptions[Number(key)]?.label }} {{ count }}
          </ElTag>
        </div>
        <ElTable :data="previewList">
          <ElTableColumn label="文件" prop="name" min-width="200" />
          <ElTableColumn label="处理结果" width="130">
            <template #default="scope">
              <ElTag
                :type="
                  KnowledgeImportResultOptions[scope.row.result]?.type as any
                "
              >
                {{ KnowledgeImportResultOptions[scope.row.result]?.label }}
              </ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn label="说明" min-width="260">
            <template #default="scope">
              <span v-if="scope.row.matchedDocumentName">
                旧文档：{{ scope.row.matchedDocumentName }}；
              </span>
              {{ scope.row.message }}
            </template>
          </ElTableColumn>
        </ElTable>
        <div v-if="hasReject" class="mt-2 text-xs text-red-500">
          冲突动作为“拒绝”：移除重复文件后才能提交。
        </div>
      </div>
      <template #footer>
        <ElButton v-if="hasReject" type="primary" @click="removeRejected">
          移除重复项
        </ElButton>
        <ElButton
          v-else
          type="primary"
          :loading="submitLoading"
          @click="doCreate"
        >
          确认提交
        </ElButton>
        <ElButton
          v-if="previewChanged && modelData.importItems?.length"
          @click="skipChanged"
        >
          不导入这些文件，查看已处理结果
        </ElButton>
        <ElButton @click="previewModalApi.close()">取消</ElButton>
      </template>
    </PreviewModal>
  </div>
</template>
