<script lang="ts" setup>
import type {
  AiSandboxConfigRespVO,
  AiSandboxConfigTestRespVO,
} from '#/api/ai1/sandbox';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { AiSandboxBackendTypeEnum } from '@vben/constants';
import { formatMsDuration } from '@vben/utils';

import { ElAlert, ElButton, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSandboxConfig,
  getSandboxConfig,
  testSandboxConfig,
  updateSandboxConfig,
} from '#/api/ai1/sandbox';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

/** AI 沙箱配置表单：Docker 与 Runner（宿主机执行），执行后端创建后不能修改 */
defineOptions({ name: 'AiSandboxForm' });

const emit = defineEmits(['success']);
const formData = ref<AiSandboxConfigRespVO>();
const testLoading = ref(false); // 测试中
const testResult = ref<AiSandboxConfigTestRespVO>(); // 测试结果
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
});

/** 测试：按表单校验工作目录根可写；Docker 用临时容器验证镜像可启动、/workspace 可读写，Runner 验证宿主 Shell 可执行；不保存 */
async function handleTest() {
  // 只校验测试用到的字段：不要求可用用户、状态等保存字段
  const values = await formApi.getValues();
  const fields =
    values.backendType === AiSandboxBackendTypeEnum.DOCKER
      ? ['name', 'backendType', 'image', 'workspaceRoot', 'idleTimeoutSeconds']
      : ['name', 'backendType', 'workspaceRoot'];
  const results = await Promise.all(
    fields.map((field) => formApi.validateField(field)),
  );
  if (results.some((result) => result?.valid === false)) {
    return;
  }
  testLoading.value = true;
  testResult.value = undefined;
  try {
    testResult.value = await testSandboxConfig({
      ...formData.value,
      ...values,
    } as AiSandboxConfigRespVO);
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
    // 提交表单
    const values = await formApi.getValues();
    const data = {
      ...formData.value,
      ...values,
    } as AiSandboxConfigRespVO;
    try {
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
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    // 加载数据
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const config = await getSandboxConfig(data.id);
      formData.value = config;
      // 设置到 values
      await formApi.setValues({
        ...config,
        userIds: config.userIds ?? [],
      });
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
