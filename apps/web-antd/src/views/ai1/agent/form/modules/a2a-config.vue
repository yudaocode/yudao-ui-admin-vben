<!-- AI Agent 编排台的远端 A2A 连接配置：连接方式、Agent 名称；Well-Known 地址填服务地址、Agent Card 路径、鉴权请求头，Nacos 注册中心填连接参数 -->
<script lang="ts" setup>
import type { Rule } from 'ant-design-vue/es/form';

import type { AiAgentA2aConfig } from '#/api/ai1/agent';

import { computed, ref } from 'vue';

import { AiA2aTypeEnum, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import {
  Alert,
  FormItem,
  Input,
  RadioButton,
  RadioGroup,
} from 'ant-design-vue';

import KeyValueEditor from './key-value-editor.vue';

/** AI Agent 编排台的远端 A2A 连接配置；放在编排台的表单里，校验随表单一起执行 */
defineOptions({ name: 'AiAgentA2aConfig' });

const RELATIVE_CARD_PATH_DEFAULT = '/.well-known/agent-card.json'; // 默认的 Agent Card 路径
const NACOS_PROPERTY_NAMES = [
  'serverAddr',
  'namespace',
  'username',
  'password',
  'accessKey',
  'secretKey',
  'endpoint',
  'endpointPort',
  'contextPath',
  'clusterName',
]; // 允许填写的 Nacos 连接参数，取自后端 AiA2aUtils
const NACOS_SERVER_ADDR_MESSAGE = '请添加 serverAddr 并填写 Nacos 的地址';

const config = defineModel<AiAgentA2aConfig>({ required: true }); // 连接配置
const nacos = computed(() => config.value.type === AiA2aTypeEnum.NACOS);

const headersRef = ref<InstanceType<typeof KeyValueEditor>>(); // 鉴权请求头的编辑器
const nacosRef = ref<InstanceType<typeof KeyValueEditor>>(); // Nacos 连接参数的编辑器

const typeRules: Rule[] = [
  { required: true, message: '连接方式不能为空', trigger: 'change' },
];
const agentNameRules: Rule[] = [
  {
    required: true,
    whitespace: true,
    message: 'Agent 名称不能为空',
    trigger: 'blur',
  },
];
const baseUrlRules: Rule[] = [
  {
    required: true,
    whitespace: true,
    message: '服务地址不能为空',
    trigger: 'blur',
  },
  {
    pattern: /^https?:\/\/[^\s?#@]+$/i,
    message: '请输入 http / https 地址，不带查询参数',
    trigger: 'blur',
  },
];
const cardPathRules: Rule[] = [
  {
    pattern: /^\/\S*$/,
    message: 'Agent Card 路径必须以 / 开头',
    trigger: 'blur',
  },
];

/** 键值的校验：名称由编辑器按行校验（不能为空、不能重复），值不能为空 */
function createEntryRules(
  editorRef: typeof headersRef,
  valueMessage: string,
): Rule[] {
  return [
    {
      validator: async (_rule: Rule, value?: Record<string, string>) => {
        const error = editorRef.value?.validate();
        if (error) {
          throw new Error(error);
        }
        if (Object.values(value ?? {}).some((item) => !item?.trim())) {
          throw new Error(valueMessage);
        }
      },
      trigger: 'change',
    },
  ];
}
const entryRules = createEntryRules(
  headersRef,
  '请求头的值不能为空，请填写或删除这一行',
);
const nacosRules: Rule[] = [
  {
    validator: async (_rule: Rule, value?: Record<string, string>) => {
      if (!value?.serverAddr?.trim()) {
        throw new Error(NACOS_SERVER_ADDR_MESSAGE);
      }
    },
    trigger: 'change',
  },
  ...createEntryRules(nacosRef, '连接参数的值不能为空，请填写或删除这一行'),
];
</script>

<template>
  <div class="mb-3 text-base font-bold">A2A 连接配置</div>
  <Alert
    type="info"
    show-icon
    class="mb-4"
    message="只作为 A2A 客户端调用对方的智能体：提问转发给远端，上下文由远端按会话维护"
  />
  <FormItem
    label="连接方式"
    :name="['a2aConfig', 'type']"
    :rules="typeRules"
    :extra="
      nacos
        ? '按 Agent 名称从 Nacos 读取 Agent Card；后端需引入 Nacos 的按需依赖'
        : '按「服务地址 + Agent Card 路径」读取 Agent Card'
    "
  >
    <RadioGroup
      v-model:value="config.type"
      button-style="solid"
      option-type="button"
    >
      <RadioButton
        v-for="dict in getIntDictOptions(DICT_TYPE.AI_A2A_TYPE)"
        :key="dict.value"
        :value="dict.value"
      >
        {{ dict.label }}
      </RadioButton>
    </RadioGroup>
  </FormItem>
  <FormItem
    label="Agent 名称"
    :name="['a2aConfig', 'agentName']"
    :rules="agentNameRules"
  >
    <Input
      v-model:value="config.agentName"
      :maxlength="64"
      :placeholder="
        nacos ? '在 Nacos 里注册的 Agent 名称' : '远端 Agent 的名称，用于展示'
      "
    />
  </FormItem>

  <!-- Well-Known 地址 -->
  <template v-if="!nacos">
    <FormItem
      label="服务地址"
      :name="['a2aConfig', 'baseUrl']"
      :rules="baseUrlRules"
    >
      <Input
        v-model:value="config.baseUrl"
        :maxlength="500"
        placeholder="https://agent.example.com"
      />
    </FormItem>
    <FormItem
      label="Card 路径"
      :name="['a2aConfig', 'relativeCardPath']"
      :rules="cardPathRules"
      :extra="`默认 ${RELATIVE_CARD_PATH_DEFAULT}，最终地址 = 服务地址 + 路径`"
    >
      <Input
        v-model:value="config.relativeCardPath"
        :maxlength="200"
        :placeholder="RELATIVE_CARD_PATH_DEFAULT"
      />
    </FormItem>
    <FormItem
      label="鉴权请求头"
      :name="['a2aConfig', 'authHeaders']"
      :rules="entryRules"
      extra="读取 Agent Card、发送消息时都会带上"
    >
      <KeyValueEditor
        ref="headersRef"
        v-model="config.authHeaders"
        :secret-keys="['*']"
        key-placeholder="名称，例如 Authorization"
        value-placeholder="值，例如 Bearer xxx"
        add-text="添加请求头"
      />
    </FormItem>
  </template>

  <!-- Nacos 注册中心 -->
  <FormItem
    v-else
    label="连接参数"
    :name="['a2aConfig', 'nacosProperties']"
    :rules="nacosRules"
    extra="serverAddr 必填，例如 127.0.0.1:8848"
  >
    <KeyValueEditor
      ref="nacosRef"
      v-model="config.nacosProperties"
      :key-options="NACOS_PROPERTY_NAMES"
      :secret-keys="['password', 'secretKey']"
      key-placeholder="请选择参数"
      add-text="添加参数"
    />
  </FormItem>
</template>
