<!-- 知识库文档导入页：新增导入，或修改已有文档的分段规则 -->
<script lang="ts" setup>
import type { AiKnowledgeRespVO } from '#/api/ai/knowledge';

import {
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import { KnowledgeChunkStrategyEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { parseId } from '@vben/utils';

import { ElCard, ElMessage } from 'element-plus';

import { getKnowledge } from '#/api/ai/knowledge';
import { getKnowledgeDocument } from '#/api/ai/knowledge/document';

import ProcessStep from './modules/process-step.vue';
import SplitStep from './modules/split-step.vue';
import UploadStep from './modules/upload-step.vue';

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const uploadDocumentRef = ref<InstanceType<typeof UploadStep>>();
const documentSegmentRef = ref<InstanceType<typeof SplitStep>>();
const processCompleteRef = ref<InstanceType<typeof ProcessStep>>();
const currentStep = ref(0); // 步骤控制
const steps = [
  { title: '导入来源' },
  { title: '导入规则' },
  { title: '提交导入' },
];
const knowledge = ref<AiKnowledgeRespVO>(); // 知识库，用于只读展示解析设置
const formData = ref({
  knowledgeId: undefined as any, // 知识库编号
  id: undefined as any, // 编辑的文档编号(documentId)
  chunkStrategy: KnowledgeChunkStrategyEnum.AUTO, // 分段方式
  chunkMaxTokens: 500 as number | undefined, // 分段最大 token 数
  chunkOverlapTokens: undefined as number | undefined, // 分段重叠 token 数，留空按切分器默认值
  delimiter: undefined as string | undefined, // 分隔符
  chunkRegex: undefined as string | undefined, // 分段正则
  chunkModelId: undefined as number | undefined, // 智能分段模型
  documentIds: [] as number[], // 提交后实际导入的文档编号
  importItems: [] as any[], // 提交后每个文件的导入结果
  list: [] as Array<{
    chunks?: Array<{
      content?: string;
      contentLength?: number;
      tokens?: number;
    }>;
    fileSize?: number; // 原文件字节数
    id?: number; // 文档编号
    name: string; // 文档名称
    source?: number; // 来源：10 上传；20 远程链接
    url: string; // 文档 URL
  }>, // 用于存储导入的文件列表
});

provide('parent', getCurrentInstance()); // 提供 parent 给子组件使用

/** 初始化数据 */
async function initData() {
  // 【新增场景】从路由参数中获取知识库 ID
  formData.value.knowledgeId = parseId(route.query.knowledgeId);
  // 【修改场景】从路由参数中获取文档 ID，只改分段规则
  const documentId = parseId(route.query.id);
  if (
    route.query.id === undefined ? !formData.value.knowledgeId : !documentId
  ) {
    ElMessage.error('参数错误，知识库或文档编号无效');
    await handleBack();
    return;
  }
  if (documentId) {
    const document = await getKnowledgeDocument(documentId);
    Object.assign(formData.value, {
      id: document.id,
      knowledgeId: document.knowledgeId,
      chunkStrategy: document.chunkStrategy,
      chunkMaxTokens: document.chunkMaxTokens,
      chunkOverlapTokens: document.chunkOverlapTokens,
      delimiter: document.delimiter,
      chunkRegex: document.chunkRegex,
      chunkModelId: document.chunkModelId,
    });
    formData.value.list = [
      {
        id: document.id,
        name: document.name,
        url: document.url as string,
        source: document.source,
      },
    ];
    // 进入下一步
    goToNextStep();
  }
  // 解析设置只读展示
  if (formData.value.knowledgeId) {
    knowledge.value = await getKnowledge(formData.value.knowledgeId);
  }
}

/** 切换到下一步 */
function goToNextStep() {
  if (currentStep.value < steps.length - 1) {
    currentStep.value++;
  }
}

/** 切换到上一步 */
function goToPrevStep() {
  if (currentStep.value > 0) {
    currentStep.value--;
  }
}

/** 返回列表页 */
async function handleBack() {
  // 先关闭当前页签
  await tabs.closeCurrentTab();
  // 跳转到列表页
  router.push({
    name: 'AiKnowledgeDocument',
    query: { knowledgeId: formData.value.knowledgeId },
  });
}

/** 初始化 */
onMounted(initData);

/** 卸载 */
onBeforeUnmount(() => {
  // 清理所有的引用
  uploadDocumentRef.value = undefined;
  documentSegmentRef.value = undefined;
  processCompleteRef.value = undefined;
});

/** 暴露方法给子组件使用 */
defineExpose({
  goToNextStep,
  goToPrevStep,
  handleBack,
});
</script>

<template>
  <Page auto-content-height content-class="relative">
    <template #doc>
      <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
    </template>
    <div class="mx-auto">
      <!-- 头部导航栏 -->
      <div
        class="absolute left-0 right-0 top-0 z-10 flex h-12 items-center border-b bg-card px-4"
      >
        <!-- 左侧标题 -->
        <div class="flex w-48 items-center overflow-hidden">
          <IconifyIcon
            icon="lucide:arrow-left"
            class="size-5 flex-shrink-0 cursor-pointer"
            @click="handleBack"
          />
          <span class="ml-2.5 truncate text-base">
            {{ formData.id ? '修改文档分段规则' : '导入知识库文档' }}
          </span>
        </div>

        <!-- 步骤条 -->
        <div class="flex h-full flex-1 items-center justify-center">
          <div class="flex h-full w-96 items-center justify-between">
            <div
              v-for="(step, index) in steps"
              :key="index"
              class="relative mx-4 flex h-full items-center"
              :class="[
                currentStep === index
                  ? 'border-b-2 border-solid border-blue-500 text-blue-500'
                  : 'text-gray-500',
              ]"
            >
              <div
                class="mr-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-solid text-base"
                :class="[
                  currentStep === index
                    ? 'border-blue-500 bg-blue-500 text-white'
                    : 'border-gray-300 bg-white text-gray-500',
                ]"
              >
                {{ index + 1 }}
              </div>
              <span class="whitespace-nowrap text-base font-bold">
                {{ step.title }}
              </span>
            </div>
          </div>
        </div>

        <div class="w-48"></div>
      </div>

      <!-- 主体内容 -->
      <ElCard :body-style="{ padding: '10px' }" class="mb-4">
        <div class="mt-12">
          <!-- 第一步：导入来源 -->
          <div v-if="currentStep === 0" class="mx-auto w-[760px] max-w-full">
            <UploadStep v-model="formData" ref="uploadDocumentRef" />
          </div>
          <!-- 第二步：导入规则 -->
          <div v-if="currentStep === 1" class="mx-auto w-[760px] max-w-full">
            <SplitStep
              v-model="formData"
              :knowledge="knowledge"
              ref="documentSegmentRef"
            />
          </div>
          <!-- 第三步：提交导入 -->
          <div v-if="currentStep === 2" class="mx-auto w-[760px] max-w-full">
            <ProcessStep :model-value="formData" ref="processCompleteRef" />
          </div>
        </div>
      </ElCard>
    </div>
  </Page>
</template>
