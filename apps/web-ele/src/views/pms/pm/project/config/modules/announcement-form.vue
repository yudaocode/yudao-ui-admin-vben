<!-- 项目公告新增和编辑表单 -->
<script lang="ts" setup>
import type { PmsProjectAnnouncementSaveReqVO } from '#/api/pms/pm/project/announcement';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createProjectAnnouncement,
  getProjectAnnouncement,
  updateProjectAnnouncement,
} from '#/api/pms/pm/project/announcement';

import { useAnnouncementFormSchema } from '../data';

defineOptions({ name: 'PmsProjectAnnouncementForm' });

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useAnnouncementFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{
  id?: number;
  projectId: number;
}>({
  class: 'w-[680px]',
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data =
        (await formApi.getValues()) as PmsProjectAnnouncementSaveReqVO;
      if (data.id) {
        await updateProjectAnnouncement(data);
        ElMessage.success('更新成功');
      } else {
        await createProjectAnnouncement(data);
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
    const data = modalApi.getData()!;
    modalApi.setState({ title: `${data.id ? '编辑' : '发布'}公告` });
    // 重置表单并回填项目编号
    await formApi.setValues({
      id: undefined,
      projectId: data.projectId,
      content: '',
      fileUrls: [],
    });
    if (data.id) {
      modalApi.lock();
      try {
        const announcement = await getProjectAnnouncement(data.id);
        await formApi.setValues({
          id: announcement.id,
          projectId: announcement.projectId,
          content: announcement.content,
          fileUrls: announcement.fileUrls ?? [],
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
