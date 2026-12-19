<!-- Agent 编排台：新增、修改【我的】Agent。左栏是基础信息、模型与对话设定，右栏是能力配置与能力预览；运行控制等在「高级设置」里。
     智能体类型为「远端 A2A」时，右栏换成 A2A 连接配置，本地的模型、系统指令、能力配置与高级设置不生效 -->
<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { AgentAdvanced } from '../data';

import type {
  AiAgentA2aConfig,
  AiAgentDraftRespVO,
  AiAgentSaveReqVO,
} from '#/api/ai/agent';

import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, DocAlert, Page, useVbenDrawer } from '@vben/common-ui';
import {
  AiA2aTypeEnum,
  AiAgentModeEnum,
  AiModelTypeEnum,
  AiToolChoiceStrategyEnum,
  CommonStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { getIntDictOptions, useTabs } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { useUserStore } from '@vben/stores';
import { parseId } from '@vben/utils';

import {
  Alert,
  Avatar,
  Button,
  Card,
  Col,
  Form,
  FormItem,
  Input,
  InputNumber,
  message,
  Row,
  Select,
  Spin,
  TabPane,
  Tabs,
  Tag,
  Textarea,
} from 'ant-design-vue';

import {
  createAgentMy,
  generateAgentDraft,
  getAgentMy,
  getSimpleAgentList,
  updateAgentMy,
} from '#/api/ai/agent';
import { getSimpleKnowledgeList } from '#/api/ai/knowledge';
import { getSimpleMcpList } from '#/api/ai/mcp';
import { getUsableSandboxConfigSimpleList } from '#/api/ai/sandbox';
import { getSimpleSkillList } from '#/api/ai/skill';
import { getSimpleToolList } from '#/api/ai/tool';
import { getSimpleWorkflowList } from '#/api/ai/workflow';
import { DictTag } from '#/components/dict-tag';
import { ImageUpload } from '#/components/upload';
import { $t } from '#/locales';
import { ModelProviderSelect, ModelSelect } from '#/views/ai/model/components';

import { PRESET_QUESTION_MAX_COUNT } from '../data';
import A2aConfig from './modules/a2a-config.vue';
import AdvancedDrawer from './modules/advanced-drawer.vue';
import Architecture from './modules/architecture.vue';
import PresetQuestions from './modules/preset-questions.vue';
import ResourceCard from './modules/resource-card.vue';

defineOptions({ name: 'AiAgentDesign' });

const route = useRoute();
const router = useRouter();
const tabs = useTabs();
const userStore = useUserStore();

const [AdvancedFormDrawer, advancedDrawerApi] = useVbenDrawer({
  connectedComponent: AdvancedDrawer,
});

const formLoading = ref(false); // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const creating = computed(() => !route.params.id); // 新增、修改是两个路由，修改的路由带编号
const createAgentMode =
  creating.value && Number(route.query.agentMode) === AiAgentModeEnum.A2A
    ? AiAgentModeEnum.A2A
    : AiAgentModeEnum.LOCAL; // 新增时由列表页经路由 query 的 agentMode 指定，刷新后保留；缺省为本地 ReAct。修改时以后端为准

/** 空的 A2A 连接配置 */
function createA2aConfig(): AiAgentA2aConfig {
  return {
    type: AiA2aTypeEnum.WELLKNOWN,
    agentName: undefined,
    baseUrl: undefined,
    relativeCardPath: undefined,
    authHeaders: {},
    nacosProperties: {},
  };
}

/** 新增时的默认值 */
function createFormData(): Partial<AiAgentSaveReqVO> & { status?: number } {
  return {
    id: undefined,
    name: undefined,
    avatar: undefined,
    description: undefined,
    category: 0,
    sort: 0,
    providerId: undefined,
    modelId: undefined,
    temperature: undefined,
    maxTokens: undefined,
    systemPrompt: undefined,
    welcomeMessage: undefined,
    presetQuestions: [],
    skillEnabled: false,
    skillIds: [],
    mcpEnabled: false,
    mcpIds: [],
    toolEnabled: false,
    toolIds: [],
    workflowEnabled: false,
    workflowIds: [],
    knowledgeEnabled: false,
    knowledgeBaseIds: [],
    webSearchEnabled: false,
    memoryEnabled: false,
    subAgentEnabled: false,
    subAgentIds: [],
    sandboxConfigId: undefined, // 默认「无」
    sensitiveFilterEnabled: false,
    sensitiveWordConfigId: undefined,
    hookIds: [],
    version: '1.0.0',
    maxIterations: 10,
    showToolProcess: true,
    toolChoiceStrategy: AiToolChoiceStrategyEnum.AUTO,
    toolChoiceName: undefined,
    taskEnabled: true,
    askQuestionEnabled: true,
    compactionEnabled: true,
    compactionConfig: undefined,
    agentMode: createAgentMode,
    a2aConfig:
      createAgentMode === AiAgentModeEnum.A2A ? createA2aConfig() : undefined,
  };
}

const formRef = ref<FormInstance>();
const formData = ref(createFormData());
const formRules: Record<string, Rule[]> = {
  name: [
    {
      required: true,
      whitespace: true,
      message: 'Agent 名称不能为空',
      trigger: 'blur',
    },
  ],
  category: [{ required: true, message: '分类不能为空', trigger: 'change' }],
  providerId: [
    { required: true, message: '模型供应商不能为空', trigger: 'change' },
  ],
  modelId: [{ required: true, message: '对话模型不能为空', trigger: 'change' }],
  presetQuestions: [
    {
      validator: async (_rule: Rule, value?: (null | string)[]) => {
        const blankIndex = (value ?? []).findIndex((item) => !item?.trim());
        if (blankIndex !== -1) {
          throw new Error(
            `第 ${blankIndex + 1} 条预设问题不能为空，请填写或删除`,
          );
        }
        if ((value ?? []).length > PRESET_QUESTION_MAX_COUNT) {
          throw new Error(
            `预设问题最多 ${PRESET_QUESTION_MAX_COUNT} 条，请删除多余的问题`,
          );
        }
      },
      trigger: 'change',
    },
  ],
};
const a2a = computed(() => formData.value.agentMode === AiAgentModeEnum.A2A); // 新增时由路由 query 决定，修改时以后端返回为准，页面内不可切换
const chatable = computed(
  () =>
    formData.value.status === undefined ||
    formData.value.status === CommonStatusEnum.ENABLE,
); // 停用的 Agent 不能发起对话

/** 能力配置的资源选项：工具、工作流、MCP、知识库、Skill、子 Agent、沙箱 */
type OptionItem = { label: string; value: number };
const resourceOptions = ref<Record<string, OptionItem[]>>({});

/** 加载能力配置的资源选项：互不影响，失败的类别为空 */
async function loadResourceOptions() {
  const loaders: Record<
    string,
    () => Promise<{ id?: number; name?: string }[]>
  > = {
    tool: getSimpleToolList,
    workflow: getSimpleWorkflowList,
    mcp: getSimpleMcpList,
    knowledge: getSimpleKnowledgeList,
    skill: getSimpleSkillList,
    agent: getSimpleAgentList,
    sandbox: getUsableSandboxConfigSimpleList,
  };
  const kinds = Object.keys(loaders);
  const results = await Promise.allSettled(
    kinds.map((kind) => loaders[kind]!()),
  );
  const options: Record<string, OptionItem[]> = {};
  results.forEach((result, index) => {
    options[kinds[index]!] =
      result.status === 'fulfilled'
        ? result.value.map((item) => ({
            label: item.name ?? `#${item.id}`,
            value: item.id!,
          }))
        : [];
  });
  resourceOptions.value = options;
}

/** 加载表单：新增时回填智能创建的草稿（经路由 state 传入）；修改时读取 Agent */
async function getDetail() {
  if (creating.value) {
    const draft = window.history.state?.draft as AiAgentDraftRespVO | undefined;
    if (draft) {
      formData.value = {
        ...formData.value,
        ...draft,
        presetQuestions: draft.presetQuestions ?? [],
      };
      message.success('草稿已填入，请检查后点击「保存」');
    }
    return;
  }
  // 编号无效、读不到时提示并返回，避免停留在空表单里被当成新增保存
  const id = parseId(route.params.id);
  if (!id) {
    message.error('Agent 编号无效');
    await handleBack();
    return;
  }
  formLoading.value = true;
  try {
    const data = await getAgentMy(id);
    if (!data) {
      message.error('Agent 不存在或无权查看');
      await handleBack();
      return;
    }
    // 详情接口也返回市场中他人的 Agent（不含 A2A 配置），但只有创建者能保存
    if (data.userId !== userStore.userInfo?.id) {
      message.error('只能编辑自己创建的 Agent');
      await handleBack();
      return;
    }
    const agentMode = data.agentMode ?? AiAgentModeEnum.LOCAL;
    formData.value = {
      ...data,
      presetQuestions: data.presetQuestions ?? [],
      agentMode,
      a2aConfig:
        agentMode === AiAgentModeEnum.A2A
          ? (data.a2aConfig ?? createA2aConfig())
          : data.a2aConfig,
    };
  } catch (error) {
    // 详情加载失败时返回列表，避免停留在空表单里保存
    await handleBack();
    throw error;
  } finally {
    formLoading.value = false;
  }
}

/** 只提交当前连接方式用到的字段；另一种方式填过的内容留在表单里，切回时恢复 */
function buildA2aConfig(config: AiAgentA2aConfig): AiAgentA2aConfig {
  if (config.type === AiA2aTypeEnum.NACOS) {
    return {
      type: config.type,
      agentName: config.agentName,
      nacosProperties: config.nacosProperties,
    };
  }
  return { ...config, nacosProperties: undefined };
}

/** 提交表单；chat 为 true 时保存后去对话 */
async function handleSubmit(chat: boolean) {
  // 校验表单
  if (!formRef.value) {
    return;
  }
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  // 提交请求
  formLoading.value = true;
  try {
    const data = { ...formData.value } as AiAgentSaveReqVO;
    data.sandboxConfigId = data.sandboxConfigId || undefined; // 清空时按「无」提交
    data.sensitiveWordConfigId = data.sensitiveWordConfigId || undefined; // 清空时按未选择提交
    data.a2aConfig = a2a.value ? buildA2aConfig(data.a2aConfig!) : undefined; // 本地 ReAct 不提交连接配置
    const create = creating.value;
    if (create) {
      formData.value.id = await createAgentMy(data);
    } else {
      await updateAgentMy(data);
    }
    message.success($t('ui.actionMessage.operationSuccess'));
    promptBackup.value = undefined;
    // 去对话；或者新增后换到这个 Agent 的编排地址，继续编辑时走修改
    if (chat) {
      await tabs.closeCurrentTab();
      await router.push({
        name: 'AiSession',
        query: { agentId: String(formData.value.id) },
      });
    } else if (create) {
      await tabs.closeCurrentTab();
      await router.push({
        name: 'AiAgentDesign',
        params: { id: formData.value.id },
      });
    }
  } finally {
    formLoading.value = false;
  }
}

/** 返回 Agent 配置 */
async function handleBack() {
  await tabs.closeCurrentTab();
  await router.push({ name: 'AiAgentConfig' });
}

/** 打开高级设置 */
function handleAdvanced() {
  advancedDrawerApi.setData({ ...formData.value }).open();
}

/** 高级设置确定：写回表单，保存时一并提交 */
function handleAdvancedConfirm(data: AgentAdvanced) {
  Object.assign(formData.value, data);
}

const activeTab = ref('capability'); // 右栏的页签；切到能力预览时重新适应画布
const architectureRef = ref<InstanceType<typeof Architecture>>();

/** 系统指令的 AI 生成、AI 优化：复用草稿接口，只取其中的系统指令；替换前留一份备份用于撤销 */
const promptLoading = ref(false); // 生成中
const promptBackup = ref<string>(); // 替换前的系统指令；undefined 表示没有可撤销的内容
let promptController: AbortController | undefined; // 进行中请求的取消控制器

/** AI 生成、AI 优化系统指令 */
async function handleGeneratePrompt(optimize: boolean) {
  // 按原样提交：描述为空白时改用名称
  const description = [formData.value.description, formData.value.name].find(
    (item) => item?.trim(),
  );
  if (!description) {
    message.warning('请先填写 Agent 的名称或描述');
    return;
  }
  const current = formData.value.systemPrompt ?? '';
  if (optimize) {
    if (!current.trim()) {
      message.warning('请先填写系统指令，或使用「AI 生成」');
      return;
    }
    if (current.length > 4000) {
      message.warning('系统指令超过 4000 字，不能使用 AI 优化');
      return;
    }
  } else if (current.trim()) {
    try {
      await confirm(
        '生成的内容会替换现有的系统指令，替换后可以点击「撤销」恢复。是否继续？',
      );
    } catch {
      return;
    }
  }
  // 提交请求
  const controller = new AbortController();
  promptController = controller;
  promptLoading.value = true;
  try {
    const draft = await generateAgentDraft(
      {
        description,
        modelId: formData.value.modelId,
        systemPrompt: optimize ? current : undefined,
      },
      controller.signal,
    );
    // 期间已离开页面：丢弃结果
    if (controller.signal.aborted || !draft?.systemPrompt) {
      return;
    }
    promptBackup.value = formData.value.systemPrompt ?? '';
    formData.value.systemPrompt = draft.systemPrompt;
    message.success(optimize ? '系统指令已优化' : '系统指令已生成');
  } finally {
    if (promptController === controller) {
      promptController = undefined;
      promptLoading.value = false;
    }
  }
}

/** 撤销最近一次 AI 生成、AI 优化 */
function handleUndoPrompt() {
  formData.value.systemPrompt = promptBackup.value;
  promptBackup.value = undefined;
}

watch(activeTab, async (tab) => {
  if (tab === 'architecture') {
    await nextTick();
    architectureRef.value?.fit();
  }
});

/** 初始化 */
onMounted(() => {
  getDetail();
  loadResourceOptions();
});

/** 卸载 */
onBeforeUnmount(() => {
  promptController?.abort();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
    </template>
    <AdvancedFormDrawer @confirm="handleAdvancedConfirm" />
    <Spin :spinning="formLoading">
      <Card>
        <!-- 顶栏 -->
        <div class="mb-4 flex items-center gap-3 border-b border-border pb-3">
          <Button type="text" aria-label="返回 Agent 配置" @click="handleBack">
            <template #icon>
              <IconifyIcon icon="lucide:arrow-left" class="size-5" />
            </template>
          </Button>
          <Avatar
            :size="32"
            :src="formData.avatar || undefined"
            class="shrink-0"
          >
            <template #icon>
              <IconifyIcon icon="lucide:cpu" class="inline-block" />
            </template>
          </Avatar>
          <span class="truncate text-base font-bold">
            {{ formData.name || '新建 Agent' }}
          </span>
          <Tag class="m-0 rounded-full">v{{ formData.version || '1.0.0' }}</Tag>
          <div class="flex-1"></div>
          <span class="shrink-0 text-sm text-muted-foreground">智能体类型</span>
          <DictTag
            :type="DICT_TYPE.AI_AGENT_MODE"
            :value="formData.agentMode"
            class="shrink-0"
          />
          <Button :disabled="a2a" @click="handleAdvanced">
            <template #icon>
              <IconifyIcon icon="lucide:settings" />
            </template>
            高级设置
          </Button>
          <Button :disabled="formLoading" @click="handleSubmit(false)">
            保存
          </Button>
          <Button
            type="primary"
            :disabled="formLoading || !chatable"
            @click="handleSubmit(true)"
          >
            保存并去对话
          </Button>
        </div>

        <Form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          :label-col="{ style: { width: '100px' } }"
          class="px-3"
        >
          <Row :gutter="0">
            <!-- 左栏：基础信息、模型、对话设定 -->
            <Col :lg="12" :span="24" class="lg:pr-6">
              <div class="mb-3 text-base font-bold">基础信息</div>
              <Row :gutter="12">
                <Col :span="16">
                  <FormItem label="名称" name="name">
                    <Input
                      v-model:value="formData.name"
                      placeholder="请输入 Agent 名称"
                      :maxlength="64"
                    />
                  </FormItem>
                </Col>
                <Col :span="8">
                  <FormItem label="版本号" name="version">
                    <Input
                      v-model:value="formData.version"
                      placeholder="1.0.0"
                      :maxlength="32"
                    />
                  </FormItem>
                </Col>
                <Col :span="12">
                  <FormItem label="分类" name="category">
                    <Select
                      v-model:value="formData.category"
                      :options="getIntDictOptions(DICT_TYPE.AI_AGENT_CATEGORY)"
                      placeholder="请选择分类"
                    />
                  </FormItem>
                </Col>
                <Col :span="12">
                  <FormItem label="排序" name="sort">
                    <InputNumber
                      v-model:value="formData.sort"
                      :min="0"
                      class="!w-full"
                    />
                  </FormItem>
                </Col>
              </Row>
              <FormItem label="头像" name="avatar">
                <ImageUpload v-model:value="formData.avatar" />
              </FormItem>
              <FormItem label="描述" name="description">
                <Textarea
                  v-model:value="formData.description"
                  :rows="2"
                  :maxlength="500"
                  placeholder="请输入 Agent 描述"
                />
              </FormItem>

              <Alert
                v-if="a2a"
                type="warning"
                show-icon
                class="mb-4"
                message="远端 A2A 智能体由对方运行"
                description="本地的模型、系统指令、能力配置与高级设置不生效，欢迎语、预设问题仍然在对话页展示。"
              />

              <template v-if="!a2a">
                <div
                  class="mb-3 border-t border-border pt-4 text-base font-bold"
                >
                  模型
                </div>
                <Row :gutter="12">
                  <Col :span="12">
                    <FormItem label="供应商" name="providerId">
                      <ModelProviderSelect
                        v-model="formData.providerId"
                        @change="formData.modelId = undefined"
                      />
                    </FormItem>
                  </Col>
                  <Col :span="12">
                    <FormItem label="对话模型" name="modelId">
                      <ModelSelect
                        v-model="formData.modelId"
                        :type="AiModelTypeEnum.CHAT"
                        :provider-id="formData.providerId"
                        placeholder="请选择对话模型"
                      />
                    </FormItem>
                  </Col>
                  <Col :span="12">
                    <FormItem label="温度参数" name="temperature">
                      <InputNumber
                        v-model:value="formData.temperature"
                        :min="0"
                        :max="2"
                        :step="0.1"
                        :precision="1"
                        placeholder="默认"
                        class="!w-full"
                      />
                    </FormItem>
                  </Col>
                  <Col :span="12">
                    <FormItem label="最大 Token" name="maxTokens">
                      <InputNumber
                        v-model:value="formData.maxTokens"
                        :min="1"
                        :step="256"
                        placeholder="默认"
                        class="!w-full"
                      />
                    </FormItem>
                  </Col>
                </Row>
              </template>

              <div class="mb-3 border-t border-border pt-4 text-base font-bold">
                对话设定
              </div>
              <FormItem v-if="!a2a" label="系统指令" name="systemPrompt">
                <div class="mb-1.5 flex items-center justify-end gap-1">
                  <Button
                    type="link"
                    size="small"
                    :loading="promptLoading"
                    @click="handleGeneratePrompt(false)"
                  >
                    <template #icon>
                      <IconifyIcon icon="lucide:wand-sparkles" />
                    </template>
                    AI 生成
                  </Button>
                  <Button
                    type="link"
                    size="small"
                    :disabled="promptLoading"
                    @click="handleGeneratePrompt(true)"
                  >
                    <template #icon>
                      <IconifyIcon icon="lucide:pen-line" />
                    </template>
                    AI 优化
                  </Button>
                  <Button
                    v-if="promptBackup !== undefined"
                    type="link"
                    size="small"
                    :disabled="promptLoading"
                    @click="handleUndoPrompt"
                  >
                    <template #icon>
                      <IconifyIcon icon="lucide:undo-2" />
                    </template>
                    撤销
                  </Button>
                </div>
                <Textarea
                  v-model:value="formData.systemPrompt"
                  :rows="12"
                  :maxlength="10_000"
                  show-count
                  :disabled="promptLoading"
                  placeholder="请输入 Agent 系统指令；也可以先填写名称、描述，再点击「AI 生成」"
                />
              </FormItem>
              <FormItem label="欢迎语" name="welcomeMessage">
                <Textarea
                  v-model:value="formData.welcomeMessage"
                  :rows="2"
                  :maxlength="500"
                  show-count
                  placeholder="新会话中展示的欢迎语"
                />
              </FormItem>
              <FormItem label="预设问题" name="presetQuestions">
                <PresetQuestions
                  v-model="formData.presetQuestions"
                  :max="PRESET_QUESTION_MAX_COUNT"
                />
              </FormItem>
            </Col>

            <!-- 右栏：能力配置、能力预览；远端 A2A 时是连接配置 -->
            <Col
              :lg="12"
              :span="24"
              class="border-t border-border pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"
            >
              <A2aConfig
                v-if="a2a && formData.a2aConfig"
                v-model="formData.a2aConfig"
              />
              <Tabs v-else v-model:active-key="activeTab">
                <TabPane key="capability" tab="能力配置">
                  <div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    <ResourceCard
                      v-model:enabled="formData.toolEnabled"
                      title="工具"
                      icon="lucide:wrench"
                      description="模型可以调用的自定义工具"
                      :count="formData.toolIds?.length"
                    >
                      <Select
                        v-model:value="formData.toolIds"
                        mode="multiple"
                        allow-clear
                        show-search
                        option-filter-prop="label"
                        :options="resourceOptions.tool"
                        :disabled="!formData.toolEnabled"
                        aria-label="关联工具"
                        placeholder="请选择工具"
                        class="w-full"
                      />
                    </ResourceCard>
                    <ResourceCard
                      v-model:enabled="formData.workflowEnabled"
                      title="工作流"
                      icon="lucide:workflow"
                      description="已发布工作流挂载为可调用工具"
                      :count="formData.workflowIds?.length"
                    >
                      <Select
                        v-model:value="formData.workflowIds"
                        mode="multiple"
                        allow-clear
                        show-search
                        option-filter-prop="label"
                        :options="resourceOptions.workflow"
                        :disabled="!formData.workflowEnabled"
                        aria-label="关联工作流"
                        placeholder="请选择已发布的工作流"
                        class="w-full"
                      />
                    </ResourceCard>
                    <ResourceCard
                      v-model:enabled="formData.mcpEnabled"
                      title="MCP"
                      icon="lucide:link"
                      description="接入 MCP 服务提供的工具"
                      :count="formData.mcpIds?.length"
                    >
                      <Select
                        v-model:value="formData.mcpIds"
                        mode="multiple"
                        allow-clear
                        show-search
                        option-filter-prop="label"
                        :options="resourceOptions.mcp"
                        :disabled="!formData.mcpEnabled"
                        aria-label="关联 MCP"
                        placeholder="请选择 MCP"
                        class="w-full"
                      />
                    </ResourceCard>
                    <ResourceCard
                      v-model:enabled="formData.knowledgeEnabled"
                      title="知识库"
                      icon="lucide:book-open"
                      description="回答前检索知识库里的内容"
                      :count="formData.knowledgeBaseIds?.length"
                    >
                      <Select
                        v-model:value="formData.knowledgeBaseIds"
                        mode="multiple"
                        allow-clear
                        show-search
                        option-filter-prop="label"
                        :options="resourceOptions.knowledge"
                        :disabled="!formData.knowledgeEnabled"
                        aria-label="关联知识库"
                        placeholder="请选择知识库"
                        class="w-full"
                      />
                    </ResourceCard>
                    <ResourceCard
                      v-model:enabled="formData.skillEnabled"
                      title="Skill"
                      icon="lucide:wand-sparkles"
                      description="按需加载的技能说明与脚本"
                      :count="formData.skillIds?.length"
                    >
                      <Select
                        v-model:value="formData.skillIds"
                        mode="multiple"
                        allow-clear
                        show-search
                        option-filter-prop="label"
                        :options="resourceOptions.skill"
                        :disabled="!formData.skillEnabled"
                        aria-label="关联 Skill"
                        placeholder="请选择 Skill"
                        class="w-full"
                      />
                    </ResourceCard>
                    <ResourceCard
                      v-model:enabled="formData.subAgentEnabled"
                      title="子 Agent"
                      icon="lucide:bot"
                      description="可以委派任务的其他 Agent"
                      :count="formData.subAgentIds?.length"
                    >
                      <Select
                        v-model:value="formData.subAgentIds"
                        mode="multiple"
                        allow-clear
                        show-search
                        option-filter-prop="label"
                        :options="resourceOptions.agent"
                        :disabled="!formData.subAgentEnabled"
                        aria-label="关联子 Agent"
                        placeholder="请选择可委派任务的 Agent"
                        class="w-full"
                      />
                    </ResourceCard>
                  </div>

                  <div
                    class="mb-3 mt-4 border-t border-border pt-4 text-base font-bold"
                  >
                    其他能力
                  </div>
                  <div class="grid grid-cols-1 gap-3 xl:grid-cols-2">
                    <ResourceCard
                      v-model:enabled="formData.webSearchEnabled"
                      title="联网搜索"
                      icon="lucide:globe"
                      description="需要时联网搜索最新的信息"
                    />
                    <ResourceCard
                      v-model:enabled="formData.memoryEnabled"
                      title="长期记忆"
                      icon="lucide:brain"
                      description="跨会话记住用户的偏好与事实"
                    />
                    <ResourceCard
                      title="代码沙箱"
                      icon="lucide:box"
                      description="在隔离环境里执行命令、读写文件"
                      :switchable="false"
                    >
                      <Select
                        v-model:value="formData.sandboxConfigId"
                        allow-clear
                        show-search
                        option-filter-prop="label"
                        :options="resourceOptions.sandbox"
                        aria-label="沙箱配置"
                        placeholder="无（不使用沙箱）"
                        class="w-full"
                      />
                    </ResourceCard>
                  </div>
                </TabPane>
                <TabPane key="architecture" tab="能力预览">
                  <Architecture ref="architectureRef" :agent="formData" />
                </TabPane>
              </Tabs>
            </Col>
          </Row>
        </Form>
      </Card>
    </Spin>
  </Page>
</template>
