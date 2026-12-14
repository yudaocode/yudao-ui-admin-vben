<script lang="ts" setup>
import type { WorkflowNameValue } from '#/views/ai1/workflow/utils';

import { ref, watch } from 'vue';

import {
  Form,
  FormItem,
  Input,
  InputNumber,
  RadioGroup,
  Select,
  TextArea,
} from 'antdv-next';

import {
  WORKFLOW_HTTP_BODY_TYPES,
  WORKFLOW_HTTP_METHODS,
} from '#/views/ai1/workflow/utils';

import NameValueList from './name-value-list.vue';
import NodeReferenceTags from './node-reference-tags.vue';

/** AI 工作流：HTTP 请求节点配置 */
defineOptions({ name: 'AiWorkflowHttpNodeForm' });

defineProps<{
  references: string[]; // 可引用变量
}>();

const config = defineModel<Record<string, any>>('config', { required: true });

const methodOptions = WORKFLOW_HTTP_METHODS.map((value) => ({
  label: value,
  value,
}));

/** 最近聚焦的输入框：地址、请求体，或某个列表项的值 */
const focusTarget = ref<{ field: string; index?: number }>({ field: 'url' });

/** 记录聚焦的列表项 */
function handleFocus(field: string, index: number) {
  focusTarget.value = { field, index };
}

/** 点击变量：追加到最近聚焦的输入框 */
function handleInsert(reference: string) {
  const { field, index } = focusTarget.value;
  if (index === undefined) {
    config.value[field] = (config.value[field] || '') + reference;
    return;
  }
  const item: undefined | WorkflowNameValue = config.value[field]?.[index];
  if (item) {
    item.value = (item.value || '') + reference;
  }
}

/** GET 不带请求体、只有 GET 可以重试：切换方法时清理不适用的配置 */
watch(
  () => config.value.method,
  (method) => {
    if (method === 'GET') {
      config.value.bodyType = 'none';
    } else {
      config.value.maxRetries = undefined;
    }
  },
);
</script>

<template>
  <Form layout="vertical">
    <FormItem label="请求地址" required>
      <div class="flex w-full gap-2">
        <Select
          v-model:value="config.method"
          class="!w-[110px] shrink-0"
          :options="methodOptions"
        />
        <Input
          v-model:value="config.url"
          placeholder="https://api.example.com/path"
          @focus="focusTarget = { field: 'url' }"
        />
      </div>
      <div class="text-muted-foreground mt-1 text-xs leading-[18px]">
        协议、主机必须直接填写，路径可引用变量；不跟随重定向
      </div>
    </FormItem>

    <FormItem label="查询参数">
      <NameValueList
        v-model="config.params"
        field="params"
        @focus="handleFocus"
      />
    </FormItem>
    <FormItem label="请求头">
      <NameValueList
        v-model="config.headers"
        field="headers"
        @focus="handleFocus"
      />
      <div class="text-muted-foreground mt-1 text-xs">
        Host、Connection、Content-Length
        等连接控制类请求头由客户端管理，不能配置
      </div>
    </FormItem>

    <FormItem label="请求体">
      <RadioGroup
        v-model:value="config.bodyType"
        :disabled="config.method === 'GET'"
        button-style="solid"
        option-type="button"
        :options="WORKFLOW_HTTP_BODY_TYPES"
      />
    </FormItem>
    <FormItem v-if="config.bodyType === 'json' || config.bodyType === 'text'">
      <TextArea
        v-model:value="config.body"
        :rows="6"
        :placeholder="
          config.bodyType === 'json'
            ? '例如：{&quot;q&quot;: {{start.query}}}'
            : '文本内容'
        "
        @focus="focusTarget = { field: 'body' }"
      />
      <div
        v-if="config.bodyType === 'json'"
        class="text-muted-foreground mt-1 text-xs"
      >
        引用按 JSON 值替换（字符串自动加引号、转义），不要再加引号
      </div>
    </FormItem>
    <FormItem v-if="config.bodyType === 'form'">
      <NameValueList v-model="config.form" field="form" @focus="handleFocus" />
    </FormItem>

    <div class="flex gap-2">
      <FormItem label="超时（秒）" class="flex-1">
        <InputNumber
          v-model:value="config.timeoutSeconds"
          class="!w-full"
          :min="1"
          :max="30"
          :precision="0"
          placeholder="默认 10"
        />
      </FormItem>
      <FormItem label="失败重试次数" class="flex-1">
        <InputNumber
          v-model:value="config.maxRetries"
          class="!w-full"
          :min="0"
          :max="2"
          :precision="0"
          :disabled="config.method !== 'GET'"
          placeholder="仅 GET"
        />
      </FormItem>
    </div>
    <div class="text-muted-foreground text-xs">
      输出：<code v-pre>{{ 节点编号.statusCode }}</code>、<code v-pre>{{ 节点编号.contentType }}</code>、<code v-pre>{{ 节点编号.body }}</code>（JSON 响应为对象，可继续取字段）；非 2xx 也作为输出；响应体默认不超过 1
      MB，超过时节点失败
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </Form>
</template>
