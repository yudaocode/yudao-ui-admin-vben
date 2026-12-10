<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createKnowledgeDocument } from '#/api/pms/kb/content/document';
import { PmsKnowledgeDocumentType } from '#/views/pms/kb/utils/constants';

import { useFormSchema } from '../data';

defineOptions({ name: 'PmsKnowledgeDocumentCreateForm' });

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    const data = modalApi.getData() as {
      folderId: number;
      libraryId: number;
      parentId: number;
    };
    modalApi.lock();
    try {
      // 提交请求
      const values = await formApi.getValues();
      await createKnowledgeDocument({
        libraryId: data.libraryId,
        folderId: data.folderId,
        parentId: data.parentId,
        title: values.title,
        type: PmsKnowledgeDocumentType.RICH_TEXT,
      });
      ElMessage.success('创建成功');
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    await formApi.setValues({ title: '' });
  },
});
</script>

<template>
  <Modal title="新建文档" class="w-[520px]">
    <Form class="mx-4" />
  </Modal>
</template>
