<script lang="ts" setup>
import type { ProviderHeaderRow } from '../data';

import type {
  AiModelProviderRespVO,
  AiModelProviderSaveReqVO,
} from '#/api/ai1/model/provider';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createModelProvider,
  getModelProvider,
  updateModelProvider,
} from '#/api/ai1/model/provider';
import { $t } from '#/locales';

import { useProviderFormSchema } from '../data';
import HeaderList from './provider-header-list.vue';

/** AI 模型供应商表单 */
defineOptions({ name: 'AiModelProviderForm' });

const emit = defineEmits(['success']);
const formData = ref<AiModelProviderRespVO>();
const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['模型供应商'])
    : $t('ui.actionTitle.create', ['模型供应商']);
});

/** 仅完整的 ${ENV} 占位符回填；脱敏值和带默认值的占位符均不回填 */
const ENV_PLACEHOLDER = /^\$\{[A-Z_][\w.-]*\}$/i;

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useProviderFormSchema(),
  showDefaultActions: false,
});

/** 校验并转换 Header 行 */
function buildHeaders(rows?: ProviderHeaderRow[]) {
  const headers = (rows ?? [])
    .map((item) => ({
      key: String(item.key ?? '').trim(),
      value: item.value ?? '',
    }))
    .filter((item) => item.key || item.value);
  if (headers.some((item) => !item.key)) {
    ElMessage.warning('Header 名称不能为空');
    return undefined;
  }
  const names = headers.map((item) => item.key.toLowerCase());
  if (new Set(names).size !== names.length) {
    ElMessage.warning('Header 名称不能重复（不区分大小写）');
    return undefined;
  }
  // 传空对象，确保能清空 Header
  return Object.fromEntries(headers.map(({ key, value }) => [key, value]));
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    // 提交表单
    const { headerList, ...rest } = await formApi.getValues();
    const headers = buildHeaders(headerList);
    if (!headers) {
      return;
    }
    const data = { ...rest, headers } as AiModelProviderSaveReqVO;
    // 留空表示不修改密钥，不传该字段
    if (!data.apiKey) {
      delete data.apiKey;
    }
    modalApi.lock();
    try {
      await (formData.value?.id
        ? updateModelProvider(data)
        : createModelProvider(data));
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    // 加载数据
    const data = modalApi.getData() as AiModelProviderRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getModelProvider(data.id);
      const { apiKey, headers } = formData.value;
      // 设置到 values
      await formApi.setValues({
        ...formData.value,
        apiKey: apiKey && ENV_PLACEHOLDER.test(apiKey) ? apiKey : undefined,
        headerList: Object.entries(headers || {}).map(([key, value]) => ({
          key,
          value,
        })),
      });
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-1/2">
    <Form class="mx-4">
      <template #headerList="slotProps">
        <HeaderList
          :model-value="slotProps.componentField.modelValue"
          @update:model-value="
            slotProps.componentField['onUpdate:modelValue']($event)
          "
        />
      </template>
    </Form>
  </Modal>
</template>
