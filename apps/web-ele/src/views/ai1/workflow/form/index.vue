<!-- 工作流新增和编辑页 -->
<script setup lang="ts">
import { onMounted, provide, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import { ElAlert, ElButton, ElCard, ElMessage } from 'element-plus';

import {
  createWorkflow,
  getWorkflow,
  updateWorkflow,
} from '#/api/ai1/workflow';
import { isVueFlowGraph } from '#/views/ai1/workflow/utils';

import BasicInfo from './basic-info.vue';
import WorkflowDesign from './workflow-design.vue';

/** AI 工作流：新建、修改。两步：基本信息、工作流设计 */
defineOptions({ name: 'AiWorkflowCreate' });

const router = useRouter();
const route = useRoute();
const tabs = useTabs();

const basicInfoRef = ref<InstanceType<typeof BasicInfo>>(); // 基本信息步骤
const workflowDesignRef = ref<InstanceType<typeof WorkflowDesign>>(); // 工作流设计步骤

/** 校验基本信息：未通过时抛出异常 */
async function validateBasic() {
  await basicInfoRef.value?.validate();
}

/** 校验工作流设计：同步画布数据并做基础校验，未通过时抛出异常 */
async function validateWorkflow() {
  await workflowDesignRef.value?.validate();
}

const currentStep = ref(-1); // 当前步骤；-1 表示数据未加载完成
const steps = [{ title: '基本信息' }, { title: '工作流设计' }]; // 切换步骤、保存前依次校验

/** 工作流表单；graph 为已保存的图字符串，保存时以 workflowData 为准 */
const formData = ref<any>({
  id: undefined,
  name: '',
  code: '',
  remark: '',
  graph: '',
  status: CommonStatusEnum.ENABLE,
});
const workflowData = ref<any>({}); // 当前编辑的工作流图，提供给设计步骤读写
provide('workflowData', workflowData);

const GRAPH_UNREADABLE_MESSAGE = '工作流图无法读取，不能进入设计或保存';
/** 已保存的图非空但无法读取：禁止进入设计和保存，避免覆盖原数据 */
const graphUnreadable = ref(false);

/**
 * 加载已保存的工作流图
 *
 * 1. 空图（空串、null、没有节点）：按新图继续设计
 * 2. Vue Flow 图：正常编辑
 * 3. 其它（解析失败、不是对象、节点无法读取）：标记为无法读取
 */
function loadWorkflowGraph(graph?: string) {
  workflowData.value = {};
  if (!graph?.trim()) {
    return;
  }
  let data: any;
  try {
    data = JSON.parse(graph);
  } catch {
    graphUnreadable.value = true;
    return;
  }
  if (data === null) {
    return;
  }
  const isObject = typeof data === 'object' && !Array.isArray(data);
  const noNodes =
    isObject &&
    (data.nodes === null ||
      data.nodes === undefined ||
      (Array.isArray(data.nodes) && data.nodes.length === 0));
  if (noNodes || isVueFlowGraph(data)) {
    workflowData.value = data;
    return;
  }
  graphUnreadable.value = true;
}

/** 图无法读取时提示，并返回 true */
function checkGraphUnreadable() {
  if (graphUnreadable.value) {
    ElMessage.error(GRAPH_UNREADABLE_MESSAGE);
  }
  return graphUnreadable.value;
}

const actionType = route.params.type as string | undefined; // 路由中的操作类型；update 时加载已保存的工作流

/** 初始化数据：修改时加载工作流与图，完成后进入第一步 */
async function initData() {
  if (actionType === 'update') {
    // 编号来自路由参数，保持字符串原样，不转 Number
    formData.value = await getWorkflow(route.params.id as string);
    loadWorkflowGraph(formData.value.graph);
    checkGraphUnreadable();
  }
  currentStep.value = 0;
}

/** 校验所有步骤数据是否完整 */
async function validateAllSteps() {
  try {
    await validateBasic();
  } catch {
    currentStep.value = 0;
    throw new Error('请完善基本信息');
  }
  try {
    await validateWorkflow();
    // 设计步骤未打开过时，还没有可保存的图数据（新建或空图），需要先进入设计
    if (!isVueFlowGraph(workflowData.value)) {
      throw new Error('请设计工作流');
    }
  } catch (error) {
    currentStep.value = 1;
    throw new Error((error as Error)?.message || '请完善工作流信息', {
      cause: error,
    });
  }
}

/** 返回列表页：先关闭当前页签 */
async function backToList() {
  await tabs.closeCurrentTab();
  await router.push({ name: 'AiWorkflow' });
}

/** 保存操作 */
async function handleSave() {
  if (checkGraphUnreadable()) {
    return;
  }
  try {
    await validateAllSteps();
    const data = {
      ...formData.value,
      graph: JSON.stringify(workflowData.value),
    };
    await (actionType === 'update'
      ? updateWorkflow(data)
      : createWorkflow(data));
    ElMessage.success('保存成功');
    await backToList();
  } catch (error: any) {
    console.error('保存失败:', error);
    ElMessage.warning(error.message || '请完善所有步骤的必填信息');
  }
}

/** 步骤切换处理 */
async function handleStepClick(index: number) {
  if (index === 1 && checkGraphUnreadable()) {
    return;
  }
  try {
    if (index !== 0) {
      await validateBasic();
    }
    if (index !== 1) {
      await validateWorkflow();
    }
    currentStep.value = index;
  } catch (error) {
    console.error('步骤切换失败:', error);
    ElMessage.warning('请先完善当前步骤必填信息');
  }
}

onMounted(initData);
</script>

<template>
  <Page auto-content-height>
    <div class="mx-auto">
      <!-- 头部导航栏 -->
      <div
        class="bg-card absolute inset-x-0 top-0 z-10 flex h-12 items-center border-b px-5"
      >
        <!-- 左侧标题 -->
        <div class="flex w-48 items-center overflow-hidden">
          <IconifyIcon
            icon="lucide:arrow-left"
            class="size-5 flex-shrink-0 cursor-pointer"
            @click="backToList"
          />
          <span
            class="ml-2.5 truncate text-base"
            :title="formData.name || '创建流程'"
          >
            {{ formData.name || '创建流程' }}
          </span>
        </div>

        <!-- 步骤条 -->
        <div class="flex h-full flex-1 items-center justify-center">
          <div class="flex h-full w-96 items-center justify-between">
            <div
              v-for="(step, index) in steps"
              :key="index"
              class="relative mx-4 flex h-full cursor-pointer items-center"
              :class="[
                currentStep === index
                  ? 'border-b-2 border-solid border-blue-500 text-blue-500'
                  : 'text-gray-500',
              ]"
              @click="handleStepClick(index)"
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

        <!-- 右侧按钮 -->
        <div class="flex w-48 items-center justify-end gap-2">
          <ElButton type="primary" @click="handleSave">保 存</ElButton>
        </div>
      </div>

      <!-- 主体内容 -->
      <ElCard class="mb-4 p-4">
        <div class="mt-12">
          <!-- 第一步：基本信息 -->
          <div v-if="currentStep === 0" class="mx-auto w-4/6">
            <ElAlert
              v-if="graphUnreadable"
              class="mb-4"
              type="error"
              :title="GRAPH_UNREADABLE_MESSAGE"
              :closable="false"
              show-icon
            />
            <BasicInfo ref="basicInfoRef" v-model="formData" />
          </div>
          <!-- 第二步：工作流设计 -->
          <WorkflowDesign
            v-if="currentStep === 1"
            ref="workflowDesignRef"
            v-model="formData"
          />
        </div>
      </ElCard>
    </div>
  </Page>
</template>
