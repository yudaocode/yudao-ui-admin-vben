<!-- MCP 新增和编辑表单：保存为私有，公开、下架由管理员在控制台操作 -->
<script lang="ts" setup>
import type {
  AiMcpConnectRespVO,
  AiMcpRespVO,
  AiMcpSaveReqVO,
  AiMcpTool,
} from '#/api/ai1/mcp';

import { computed, ref, watch } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { AI_MCP_TRANSPORT_OPTIONS, AiMcpTransportEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { formatMsDuration, isEmpty } from '@vben/utils';

import {
  ElAlert,
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElDivider,
  ElMessage,
} from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createMcpMy, getMcpMy, testMcp, updateMcpMy } from '#/api/ai1/mcp';
import { $t } from '#/locales';

import { ToolTable } from '../../components';
import { parseJsonObject, useFormSchema } from '../../data';

defineOptions({ name: 'AiMcpForm' });

const emit = defineEmits<{ success: [] }>();

const { hasAccessByCodes } = useAccess();

const title = computed(() => `${formValues.value.id ? '编辑' : '新增'} MCP`);
const formValues = ref<Record<string, any>>({}); // 表单当前值，用于生成 MCP 配置预览

const testing = ref(false); // 测试连接中
const testResult = ref<AiMcpConnectRespVO>(); // 本次打开后最近一次测试结果
const tools = ref<AiMcpTool[]>([]); // 可勾选的工具：编辑时回显已保存的快照，测试成功后替换为本轮结果
const toolsConfig = ref<string>(); // 工具列表对应的连接配置（MCP 配置预览）；新增未测试时为空
const selectedTools = ref<string[]>([]); // 勾选的工具
const confirmTools = ref<string[]>([]); // 调用前需要用户确认的工具

/** 传输方式：没有 ai1:mcp:stdio 权限时不提供本地进程（服务端同样校验） */
const transportOptions = AI_MCP_TRANSPORT_OPTIONS.filter(
  (item) =>
    item.value !== AiMcpTransportEnum.STDIO ||
    hasAccessByCodes(['ai1:mcp:stdio']),
);

/** 组装 MCP 配置：必填项为空时返回 undefined */
function buildConfig(
  values: Record<string, any>,
): Record<string, any> | undefined {
  const config: Record<string, any> = { transport: values.transport };
  if (values.transport === AiMcpTransportEnum.STDIO) {
    const command = (values.command ?? '').trim();
    if (!command) {
      return undefined;
    }
    config.command = command;
    const args = String(values.argsText ?? '')
      .split('\n')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
    if (args.length > 0) {
      config.args = args;
    }
    const env = parseJsonObject(values.env);
    if (!isEmpty(env)) {
      config.env = env;
    }
    const cwd = (values.cwd ?? '').trim();
    if (cwd) {
      config.cwd = cwd;
    }
  } else {
    const url = (values.url ?? '').trim();
    if (!url) {
      return undefined;
    }
    config.url = url;
    const headers = parseJsonObject(values.headers);
    if (!isEmpty(headers)) {
      config.headers = headers;
    }
  }
  return config;
}

/** 生成 MCP 配置预览文本 */
function buildPreviewConfig(values: Record<string, any>) {
  const config = buildConfig(values);
  return config ? JSON.stringify(config, null, 2) : '';
}

const previewConfig = computed(() => buildPreviewConfig(formValues.value)); // MCP 配置预览

const toolsExpired = computed(
  () =>
    toolsConfig.value !== undefined &&
    toolsConfig.value !== previewConfig.value,
); // 工具列表是否过期：测试成功（或打开回显）后，又修改了连接配置

const saveDisabled = computed(
  () =>
    !formValues.value.id &&
    (!testResult.value?.connectable ||
      toolsConfig.value === undefined ||
      toolsExpired.value ||
      selectedTools.value.length === 0),
); // 新增时：最近一次测试（针对当前连接配置）成功，且至少勾选一个工具，才能保存

const toolsEmptyText = computed(() => {
  if (
    testResult.value?.connectable &&
    toolsConfig.value === previewConfig.value
  ) {
    return '未发现可用工具';
  }
  return formValues.value.id
    ? '暂无已发现的工具，请先测试连接'
    : '请先测试连接，成功后至少勾选一个工具';
}); // 工具列表为空时的提示

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 140,
  },
  layout: 'horizontal',
  schema: useFormSchema(transportOptions),
  showDefaultActions: false,
  handleValuesChange: (values) => {
    formValues.value = { ...values };
  },
});

/** 同步 MCP 配置预览到只读字段 */
watch(previewConfig, (value) => {
  if (formValues.value.previewConfig !== value) {
    formApi.setFieldValue('previewConfig', value);
  }
});

/** 解析配置项：从已保存的 MCP 回显表单 */
function parseFormValues(data: AiMcpRespVO) {
  const config = parseJsonObject(data.config) ?? {};
  const headers = isEmpty(config.headers) ? data.headers : config.headers;
  return {
    id: data.id,
    name: data.name,
    transport: data.transport,
    url: config.url || data.url,
    headers: isEmpty(headers) ? '' : JSON.stringify(headers, null, 2),
    command: config.command ?? '',
    argsText: Array.isArray(config.args) ? config.args.join('\n') : '',
    env: isEmpty(config.env) ? '' : JSON.stringify(config.env, null, 2),
    cwd: config.cwd ?? '',
    status: data.status,
    requestTimeoutMs: data.requestTimeoutMs,
    description: data.description,
  };
}

/** 校验并组装请求：保存、测试连接共用；connectOnly 为 true 时（测试连接）只校验连接字段；校验不通过时返回 undefined */
async function buildSubmitData(
  connectOnly = false,
): Promise<AiMcpSaveReqVO | undefined> {
  const values = await formApi.getValues();
  const isStdio = values.transport === AiMcpTransportEnum.STDIO;
  // 1. 校验表单：测试连接不要求名称、状态等保存字段
  if (connectOnly) {
    const fields = isStdio
      ? ['transport', 'command', 'env', 'requestTimeoutMs']
      : ['transport', 'url', 'headers', 'requestTimeoutMs'];
    for (const field of fields) {
      const result = await formApi.validateField(field);
      if (result && result.valid === false) {
        return undefined;
      }
    }
  } else {
    const { valid } = await formApi.validate();
    if (!valid) {
      return undefined;
    }
  }

  // 2. 组装请求：工具快照由后端按连接配置实时获取
  const config = buildConfig(values);
  const headers = isStdio ? undefined : parseJsonObject(values.headers);
  return {
    id: values.id,
    name: values.name,
    transport: values.transport,
    status: values.status,
    description: values.description,
    requestTimeoutMs: values.requestTimeoutMs ?? undefined,
    url: isStdio ? undefined : config?.url,
    headers: headers ?? {}, // 传空对象，确保能清空请求头
    config: JSON.stringify(config),
  } as AiMcpSaveReqVO;
}

/** 测试连接：按当前表单（含未保存的修改）的连接配置试连，不保存配置 */
async function handleTest() {
  const data = await buildSubmitData(true);
  if (!data) {
    return;
  }
  const config = previewConfig.value; // 测试期间修改了连接配置，结果按测试时的配置判定过期
  // 先清空上次结果：本次失败或请求异常时，不沿用旧的成功结果启用新增保存
  testResult.value = undefined;
  testing.value = true;
  try {
    testResult.value = await testMcp({
      transport: data.transport!,
      url: data.url,
      headers: data.headers,
      config: data.config,
      requestTimeoutMs: data.requestTimeoutMs,
    });
    if (!testResult.value.connectable) {
      return;
    }
    // 连通成功：本轮工具替换列表；连接配置未变时保留仍存在的勾选，变化时需重新勾选
    const selected = toolsConfig.value === config ? selectedTools.value : [];
    tools.value = testResult.value.tools ?? [];
    toolsConfig.value = config;
    selectedTools.value = selected.filter((name) =>
      tools.value.some((tool) => tool.name === name),
    );
  } finally {
    testing.value = false;
  }
}

/** 重置状态 */
function resetState() {
  testResult.value = undefined;
  tools.value = [];
  toolsConfig.value = undefined;
  selectedTools.value = [];
  confirmTools.value = [];
  formValues.value = {};
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 1. 校验并组装请求
    const data = await buildSubmitData();
    if (!data) {
      return;
    }
    if (saveDisabled.value) {
      ElMessage.warning('请先测试连接，并至少勾选一个允许 Agent 使用的工具');
      return;
    }
    // 2.1 允许的工具：连接配置修改后未重新测试（工具已过期）时提交空列表，由后端清空；否则提交勾选
    data.allowedTools = toolsExpired.value ? [] : selectedTools.value;
    // 2.2 调用前确认的工具：只保留仍被允许的工具
    data.confirmTools = confirmTools.value.filter((name) =>
      data.allowedTools!.includes(name),
    );

    // 3. 提交请求
    modalApi.lock();
    try {
      await (data.id ? updateMcpMy(data) : createMcpMy(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetState();
      return;
    }
    resetState();
    const data = modalApi.getData() as undefined | { id?: number };
    formValues.value = { ...(await formApi.getValues()), id: data?.id };
    modalApi.setState({ confirmDisabled: saveDisabled.value });
    if (!data?.id) {
      return;
    }
    // 修改时，加载数据
    modalApi.lock();
    try {
      const mcp = await getMcpMy(data.id);
      const values = parseFormValues(mcp);
      await formApi.setValues(values);
      formValues.value = await formApi.getValues();
      // 回显已保存的工具快照与允许的工具，对应当前（已保存的）连接配置
      tools.value = mcp.toolSchemas ?? [];
      toolsConfig.value = buildPreviewConfig(values);
      selectedTools.value = (mcp.allowedTools ?? []).filter((name) =>
        tools.value.some((tool) => tool.name === name),
      );
      confirmTools.value = mcp.confirmTools ?? [];
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 保存按钮在测试中、未满足新增条件时禁用 */
watch([saveDisabled, testing], ([disabled, isTesting]) => {
  modalApi.setState({ confirmDisabled: disabled || isTesting });
});
</script>

<template>
  <Modal :title="title" class="w-[860px]">
    <Form class="mx-4" />
    <!-- 连接测试与工具授权：按当前表单试连，不保存配置 -->
    <div class="mx-4">
      <ElDivider content-position="left">连接测试与工具授权</ElDivider>
      <div class="mb-4 flex">
        <div class="w-[140px] flex-shrink-0 pr-2 text-right leading-8">
          连接测试
        </div>
        <div class="min-w-0 flex-1">
          <ElButton
            v-if="hasAccessByCodes(['ai1:mcp:update'])"
            :loading="testing"
            @click="handleTest"
          >
            <IconifyIcon icon="lucide:plug-zap" class="mr-1" /> 测试连接
          </ElButton>
          <span class="ml-3 text-xs text-muted-foreground">
            按当前表单（含未保存的修改）试连，不保存配置
          </span>
          <template v-if="testResult">
            <ElAlert
              :type="testResult.connectable ? 'success' : 'error'"
              :title="testResult.connectable ? '连接成功' : '连接失败'"
              :closable="false"
              show-icon
              class="mt-3"
            />
            <ElDescriptions :column="2" border class="mt-3">
              <ElDescriptionsItem label="服务名称">
                {{ testResult.serverName }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="服务版本">
                {{ testResult.serverVersion }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="耗时">
                {{ formatMsDuration(testResult.elapsedMs) }}
              </ElDescriptionsItem>
              <ElDescriptionsItem label="发现工具">
                {{ testResult.toolCount }} 个
              </ElDescriptionsItem>
              <ElDescriptionsItem label="测试过程" :span="2">
                <span class="whitespace-pre-wrap break-all">
                  {{ testResult.message }}
                </span>
              </ElDescriptionsItem>
            </ElDescriptions>
          </template>
        </div>
      </div>
      <div class="mb-2 flex">
        <div class="w-[140px] flex-shrink-0 pr-2 text-right leading-8">
          <span v-if="!formValues.id" class="mr-1 text-destructive"> * </span>
          允许的工具
        </div>
        <div class="min-w-0 flex-1">
          <ElAlert
            v-if="toolsExpired"
            type="warning"
            :closable="false"
            :title="
              formValues.id
                ? '连接配置已修改，请重新测试连接；直接保存将清空允许的工具'
                : '连接配置已修改，请重新测试连接，并至少勾选一个工具'
            "
            show-icon
            class="mb-3"
          />
          <div class="text-xs leading-8 text-muted-foreground">
            勾选允许 Agent 使用的工具，已选
            {{ toolsExpired ? 0 : selectedTools.length }} / {{ tools.length
            }}{{ formValues.id ? '' : '；新增时至少勾选一个' }}
          </div>
          <ToolTable
            v-model:selected="selectedTools"
            v-model:confirmed="confirmTools"
            :tools="tools"
            :empty-text="toolsEmptyText"
            :max-height="340"
            :selection-disabled="toolsExpired"
            selectable
            confirmable
          />
        </div>
      </div>
    </div>
    <template #prepend-footer>
      <span v-if="saveDisabled" class="mr-3 text-xs text-destructive">
        请先测试连接，并至少勾选一个工具
      </span>
    </template>
  </Modal>
</template>
