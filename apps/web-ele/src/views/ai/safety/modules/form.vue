<!-- 敏感词配置新增和编辑表单 -->
<script lang="ts" setup>
import type {
  AiSensitiveWordConfigRespVO,
  AiSensitiveWordConfigSaveReqVO,
} from '#/api/ai/safety';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage, ElSelect } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSensitiveWordConfig,
  getSensitiveWordConfig,
  updateSensitiveWordConfig,
} from '#/api/ai/safety';
import { $t } from '#/locales';

import { useFormSchema, WORD_MAX_COUNT } from '../data';

defineOptions({ name: 'AiSensitiveWordConfigForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}敏感词配置`,
);
const formData = ref<AiSensitiveWordConfigRespVO>();
const action = ref<number>(); // 当前命中动作，用于切换动作说明

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
  },
  layout: 'horizontal',
  schema: useFormSchema(() => action.value),
  showDefaultActions: false,
  handleValuesChange: (values) => {
    action.value = values.action;
  },
});

/** 输入敏感词：去除重复的词 */
async function handleWordsChange(value: unknown) {
  const words = Array.isArray(value)
    ? value.filter((word): word is string => typeof word === 'string')
    : [];
  await formApi.setFieldValue('words', [...new Set(words)]);
}

/** 粘贴多行文本：每行一个敏感词，合并进已有的敏感词并去重；单行文本按输入框的默认行为处理 */
async function handleWordsPaste(event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text') ?? '';
  if (!/[\r\n]/.test(text)) {
    return;
  }
  event.preventDefault();
  event.stopPropagation();
  const { words: current } = await formApi.getValues();
  const words = text.split(/[\r\n]+/).filter(Boolean);
  const merged = [...new Set([...(current ?? []), ...words])];
  if (merged.length > WORD_MAX_COUNT) {
    ElMessage.warning(
      `敏感词不能超过 ${WORD_MAX_COUNT} 个，超出的部分没有加入`,
    );
  }
  await formApi.setFieldValue('words', merged.slice(0, WORD_MAX_COUNT));
  await formApi.validateField('words');
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data =
        (await formApi.getValues()) as AiSensitiveWordConfigSaveReqVO;
      await (formData.value?.id
        ? updateSensitiveWordConfig(data)
        : createSensitiveWordConfig(data));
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
      formData.value = undefined;
      return;
    }
    const formValues = await formApi.getValues();
    action.value = formValues.action;
    // 先写入入口编号，详情返回前标题即为编辑
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      return;
    }
    formData.value = { id: data.id } as AiSensitiveWordConfigRespVO;
    modalApi.lock();
    try {
      formData.value = await getSensitiveWordConfig(data.id);
      // 设置到 values：只回显表单字段
      await formApi.setValues({
        id: formData.value.id,
        category: formData.value.category,
        name: formData.value.name,
        description: formData.value.description,
        words: formData.value.words ?? [],
        action: formData.value.action,
        replacement: formData.value.replacement,
        status: formData.value.status,
      });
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
  <Modal :title="title" class="w-[720px]">
    <Form class="mx-4">
      <template #words="slotProps">
        <div class="w-full" @paste.capture="handleWordsPaste">
          <ElSelect
            :model-value="slotProps.componentField.modelValue"
            multiple
            filterable
            allow-create
            default-first-option
            clearable
            collapse-tags
            collapse-tags-tooltip
            :max-collapse-tags="30"
            :reserve-keyword="false"
            :multiple-limit="WORD_MAX_COUNT"
            placeholder="输入后回车，支持粘贴多行（每行一个）"
            no-data-text="输入敏感词后回车"
            class="w-full"
            @update:model-value="handleWordsChange"
          />
          <div class="mt-1 text-xs leading-5 text-muted-foreground">
            共 {{ slotProps.componentField.modelValue?.length ?? 0 }}
            个；匹配时忽略大小写、全半角和繁简体
          </div>
        </div>
      </template>
    </Form>
  </Modal>
</template>
