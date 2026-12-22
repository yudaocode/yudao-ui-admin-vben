<!-- 知识库分段查看、新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'antdv-next';

import type {
  AiKnowledgeChunkRespVO,
  AiKnowledgeChunkSaveReqVO,
} from '#/api/ai/knowledge/chunk';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';

import { Form, FormItem, message, TextArea } from 'antdv-next';

import {
  createKnowledgeChunk,
  getKnowledgeChunk,
  updateKnowledgeChunk,
} from '#/api/ai/knowledge/chunk';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

type Rule = any;

defineOptions({ name: 'KnowledgeChunkForm' });

const emit = defineEmits<{ success: [] }>();

type FormType = 'create' | 'update' | 'view';

const formType = ref<FormType>('create'); // 表单的类型：view - 查看；create - 新增；update - 修改
const isView = computed(() => formType.value === 'view');
const title = computed(() => {
  if (isView.value) {
    return '查看分段';
  }
  return `${formType.value === 'create' ? '新增' : '编辑'}分段`;
});
const formData = ref<
  Partial<AiKnowledgeChunkRespVO> & { documentName?: string }
>({});
const formRef = ref<FormInstance>();
const formRules: Record<string, Rule[]> = {
  content: [{ required: true, message: '分段内容不能为空', trigger: 'blur' }],
};

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    try {
      await formRef.value!.validate();
    } catch {
      return;
    }
    modalApi.lock();
    try {
      const data = formData.value as AiKnowledgeChunkSaveReqVO;
      await (formType.value === 'create'
        ? createKnowledgeChunk(data)
        : updateKnowledgeChunk(data));
      message.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = {};
      return;
    }
    const data = modalApi.getData() as {
      documentId?: number;
      documentName?: string;
      id?: number;
      type: FormType;
    };
    formType.value = data?.type ?? 'create';
    modalApi.setState({
      showConfirmButton: !isView.value,
      cancelText: isView.value ? '关闭' : '取消',
    });
    formData.value = {
      documentId: data?.documentId,
      documentName: data?.documentName,
    };
    formRef.value?.resetFields();
    // 查看/修改时，设置数据
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getKnowledgeChunk(data.id);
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
  <Modal :title="title" class="w-[640px]">
    <Form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      :label-col="{ style: { width: '90px' } }"
      class="mx-4"
    >
      <FormItem label="所属文档">
        <span>
          {{ formData.documentName || `文档#${formData.documentId ?? ''}` }}
        </span>
      </FormItem>
      <template v-if="formType !== 'create'">
        <FormItem label="来源">
          <DictTag
            :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE"
            :value="formData.source"
          />
        </FormItem>
        <FormItem label="Token 数">{{ formData.tokens }}</FormItem>
        <FormItem v-if="isView" label="召回次数">
          <span>{{ formData.retrievalCount ?? 0 }}</span>
        </FormItem>
        <FormItem v-if="isView" label="状态">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="formData.status" />
        </FormItem>
      </template>
      <FormItem label="分段内容" name="content">
        <div v-if="isView" class="w-full whitespace-pre-wrap break-all">
          {{ formData.content }}
        </div>
        <TextArea
          v-else
          v-model:value="formData.content"
          :rows="8"
          placeholder="请输入分段内容"
        />
      </FormItem>
    </Form>
  </Modal>
</template>
