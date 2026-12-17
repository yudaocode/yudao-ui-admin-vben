<script lang="ts" setup>
import type {
  AiSandboxConfigBackendConfig,
  AiSandboxConfigRespVO,
  AiSandboxConfigSaveReqVO,
  AiSandboxConfigTestRespVO,
} from '#/api/ai1/sandbox';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  AiSandboxBackendTypeEnum,
  AiSandboxSshAuthTypeEnum,
} from '@vben/constants';
import { formatMsDuration } from '@vben/utils';

import { ElAlert, ElButton, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  cancelTestSandboxConfig,
  createSandboxConfig,
  getSandboxConfig,
  testSandboxConfig,
  updateSandboxConfig,
} from '#/api/ai1/sandbox';
import { $t } from '#/locales';

import { SANDBOX_TOOL_OPTIONS, useFormSchema } from '../data';

/** AI 沙箱配置表单：Docker、本机 Runner（宿主机执行）与远程 Runner（SSH），执行后端创建后不能修改 */
defineOptions({ name: 'AiSandboxForm' });

const emit = defineEmits(['success']);

/** 远程 Runner 的连接字段：修改后不再沿用回显的口令、私钥 */
const REMOTE_TARGET_FIELDS = new Set([
  'backendConfig.authType',
  'backendConfig.host',
  'backendConfig.hostKeyFingerprint',
  'backendConfig.port',
  'backendConfig.username',
]);

const formData = ref<AiSandboxConfigRespVO>();
const testLoading = ref(false); // 测试中
const testResult = ref<AiSandboxConfigTestRespVO>(); // 测试结果
let loadedCredential: // 编辑时回显的口令、私钥，以及回显时的连接目标
  undefined | { password?: string; privateKey?: string; target: string };
const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['沙箱配置'])
    : $t('ui.actionTitle.create', ['沙箱配置']),
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange: (_values, fieldsChanged) => {
    // 配置修改后，旧测试结果不再适用：清掉结果并取消进行中的测试
    testResult.value = undefined;
    cancelTestSandboxConfig();
    if (fieldsChanged.some((field) => REMOTE_TARGET_FIELDS.has(field))) {
      clearLoadedCredential();
    }
  },
});

/** 连接目标：主机、端口、用户名、认证方式与主机指纹 */
function getRemoteTarget(config: Record<string, any> = {}) {
  return JSON.stringify([
    config.host,
    config.port,
    config.username,
    config.authType,
    config.hostKeyFingerprint,
  ]);
}

/** 修改主机、端口、用户名、认证方式或主机指纹时，清掉仍是回显值的口令、私钥，避免旧凭据提交到新目标 */
async function clearLoadedCredential() {
  if (!loadedCredential) {
    return;
  }
  const values = await formApi.getValues();
  const config = values.backendConfig || {};
  // 回显本身触发的变化：连接目标没有变
  if (
    !loadedCredential ||
    getRemoteTarget(config) === loadedCredential.target
  ) {
    return;
  }
  const credential = loadedCredential;
  loadedCredential = undefined;
  await formApi.setValues(
    {
      backendConfig: {
        ...config,
        password:
          config.password === credential.password ? undefined : config.password,
        privateKey:
          config.privateKey === credential.privateKey
            ? undefined
            : config.privateKey,
      },
    },
    false,
  );
}

/** 按执行后端组装请求：只带该后端的参数；口令、私钥只带当前认证方式的一项，留空不带 */
async function buildRequestData(): Promise<AiSandboxConfigSaveReqVO> {
  const { backendConfig, tools, ...values } = await formApi.getValues();
  const config = backendConfig || {};
  const data = {
    ...values,
    shellEnabled: tools?.includes('shellEnabled'),
    readEnabled: tools?.includes('readEnabled'),
    writeEnabled: tools?.includes('writeEnabled'),
  } as AiSandboxConfigSaveReqVO;
  if (data.backendType === AiSandboxBackendTypeEnum.DOCKER) {
    const { image, cpus, memoryMb, pidsLimit, networkEnabled } = config;
    data.backendConfig = { image, cpus, memoryMb, pidsLimit, networkEnabled };
  } else if (data.backendType === AiSandboxBackendTypeEnum.RUNNER_REMOTE) {
    const passwordAuth = config.authType === AiSandboxSshAuthTypeEnum.PASSWORD;
    data.backendConfig = {
      host: config.host?.trim(),
      port: config.port,
      username: config.username?.trim(),
      authType: config.authType,
      password: passwordAuth ? config.password || undefined : undefined,
      privateKey: passwordAuth ? undefined : config.privateKey || undefined,
      hostKeyFingerprint: config.hostKeyFingerprint?.trim(),
    };
  }
  return data;
}

/** 测试：按表单校验工作目录根可写；Docker 用临时容器验证镜像可启动、/workspace 可读写，本机 Runner 验证宿主 Shell 可执行，远程 Runner 验证 SSH 连接与 SFTP 读写；不保存 */
async function handleTest() {
  // 只校验测试用到的字段：不要求可用用户、状态等保存字段
  const values = await formApi.getValues();
  const fields = ['name', 'backendType', 'workspaceRoot'];
  if (values.backendType === AiSandboxBackendTypeEnum.DOCKER) {
    fields.push('backendConfig.image', 'idleTimeoutSeconds');
  } else if (values.backendType === AiSandboxBackendTypeEnum.RUNNER_REMOTE) {
    fields.push(
      'backendConfig.host',
      'backendConfig.port',
      'backendConfig.username',
      'backendConfig.authType',
      values.backendConfig?.authType === AiSandboxSshAuthTypeEnum.PASSWORD
        ? 'backendConfig.password'
        : 'backendConfig.privateKey',
      'backendConfig.hostKeyFingerprint',
    );
  }
  const results = await Promise.all(
    fields.map((field) => formApi.validateField(field)),
  );
  if (results.some((result) => result?.valid === false)) {
    return;
  }
  testLoading.value = true;
  testResult.value = undefined;
  try {
    testResult.value = await testSandboxConfig(await buildRequestData());
  } finally {
    testLoading.value = false;
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = await buildRequestData();
      // 关闭命令执行时不保留命令限制
      if (!data.shellEnabled) {
        data.allowedShellCommands = [];
      }
      await (formData.value?.id
        ? updateSandboxConfig(data)
        : createSandboxConfig(data));
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    testResult.value = undefined;
    cancelTestSandboxConfig();
    loadedCredential = undefined;
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      return;
    }
    // 先写入编号：详情加载失败时也不会按新增提交
    formData.value = { id: data.id } as AiSandboxConfigRespVO;
    modalApi.lock();
    try {
      const config = await getSandboxConfig(data.id);
      // 配置已删除时，接口返回空
      if (!config) {
        ElMessage.error('沙箱配置不存在');
        await modalApi.close();
        return;
      }
      formData.value = config;
      // 设置到 values
      const backendConfig = {
        networkEnabled: false,
        port: 22,
        authType: AiSandboxSshAuthTypeEnum.PASSWORD,
        // 后端参数只覆盖有值的项：未保存的项（如端口、认证方式、允许外网）保留表单默认值
        ...(Object.fromEntries(
          Object.entries(config.backendConfig ?? {}).filter(
            ([, value]) => value !== null && value !== undefined,
          ),
        ) as AiSandboxConfigBackendConfig),
      };
      await formApi.setValues({
        ...config,
        backendConfig,
        tools: SANDBOX_TOOL_OPTIONS.filter(
          (option) => config[option.value as keyof AiSandboxConfigRespVO],
        ).map((option) => option.value),
        userIds: config.userIds ?? [],
        allowedShellCommands: config.allowedShellCommands ?? [],
      });
      loadedCredential = {
        password: backendConfig.password,
        privateKey: backendConfig.privateKey,
        target: getRemoteTarget(backendConfig),
      };
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[720px]">
    <Form class="mx-4" />
    <!-- ElAlert 自身 width: 100%，外边距放在外层，避免右侧被裁 -->
    <div v-if="testResult" class="mx-4 mt-2">
      <ElAlert
        :type="testResult.success ? 'success' : 'error'"
        :title="testResult.success ? '测试通过' : '测试未通过'"
        :description="`${testResult.message}（耗时 ${formatMsDuration(testResult.elapsedMs)}）`"
        :closable="false"
        show-icon
      />
    </div>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <ElButton :loading="testLoading" @click="handleTest">测 试</ElButton>
      </div>
    </template>
  </Modal>
</template>
