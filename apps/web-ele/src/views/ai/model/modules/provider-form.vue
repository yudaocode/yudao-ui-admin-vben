<!-- 模型供应商新增和编辑表单 -->
<script lang="ts" setup>
import type { ProviderHeaderRow } from '../data';

import type {
  AiModelProviderRespVO,
  AiModelProviderSaveReqVO,
} from '#/api/ai/model/provider';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createModelProvider,
  getModelProvider,
  updateModelProvider,
} from '#/api/ai/model/provider';
import { $t } from '#/locales';

import { useProviderFormSchema } from '../data';
import HeaderList from './provider-header-list.vue';

defineOptions({ name: 'AiModelProviderForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}模型供应商`,
);
const formData = ref<AiModelProviderRespVO>();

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
    modalApi.lock();
    try {
      // 提交表单
      const { headerList, ...rest } = await formApi.getValues();
      const headers = buildHeaders(headerList);
      if (!headers) {
        return;
      }
      const data = { ...rest, headers } as AiModelProviderSaveReqVO;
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
    const data = modalApi.getData() as AiModelProviderRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getModelProvider(data.id);
      const { headers } = formData.value;
      // 设置到 values
      await formApi.setValues({
        ...formData.value,
        headerList: Object.entries(headers || {}).map(([key, value]) => ({
          key,
          value,
        })),
      });
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-1/2">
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
