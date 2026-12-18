<!-- 文件夹新增和编辑表单 -->
<script lang="ts" setup>
import type { PmsKnowledgeFolderSaveReqVO } from '#/api/pms/kb/content/folder';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createKnowledgeFolder,
  getKnowledgeFolder,
  updateKnowledgeFolder,
} from '#/api/pms/kb/content/folder';

import { useFolderFormSchema } from '../data';

defineOptions({ name: 'PmsKnowledgeFolderForm' });

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  wrapperClass: 'grid-cols-1',
  layout: 'horizontal',
  schema: useFolderFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  class: 'w-[520px]',
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    // 提交请求
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as PmsKnowledgeFolderSaveReqVO;
      if (data.id) {
        await updateKnowledgeFolder(data);
        ElMessage.success('更新成功');
      } else {
        await createKnowledgeFolder(data);
        ElMessage.success('创建成功');
      }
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
    const data = modalApi.getData() as {
      id?: number;
      libraryId: number;
      parentId: number;
    };
    modalApi.setState({ title: `${data.id ? '编辑' : '新建'}文件夹` });
    // 重置表单并回填知识库与上级文件夹
    await formApi.setValues({
      id: undefined,
      libraryId: data.libraryId,
      parentId: data.parentId,
      title: '',
    });
    if (data.id) {
      modalApi.lock();
      try {
        const folder = await getKnowledgeFolder(data.id);
        // 回填编辑数据
        await formApi.setValues({
          id: folder.id,
          libraryId: folder.libraryId,
          parentId: folder.parentId,
          title: folder.title,
        });
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
    }
  },
});
</script>

<template>
  <Modal>
    <Form class="mx-4" />
  </Modal>
</template>
