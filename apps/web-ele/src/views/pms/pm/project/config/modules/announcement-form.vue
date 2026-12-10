<!-- 项目公告新增和编辑表单 -->
<script lang="ts" setup>
import type { PmsProjectAnnouncementSaveReqVO } from '#/api/pms/pm/project/announcement';

import { computed, ref } from 'vue';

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

const title = computed(
  () => `${formType.value === 'create' ? '发布' : '编辑'}公告`,
);
const formType = ref<'create' | 'update'>('create'); // 表单类型：create - 新增；update - 编辑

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
  formType: 'create' | 'update';
  id?: number;
  projectId: number;
}>({
  class: 'w-[680px]',
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      // 提交请求
      const data =
        (await formApi.getValues()) as PmsProjectAnnouncementSaveReqVO;
      if (formType.value === 'create') {
        await createProjectAnnouncement(data);
        ElMessage.success('创建成功');
      } else {
        await updateProjectAnnouncement(data);
        ElMessage.success('更新成功');
      }
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = modalApi.getData()!;
    formType.value = data.formType;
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
      } finally {
        modalApi.unlock();
      }
    }
  },
});
</script>

<template>
  <Modal :title="title">
    <Form class="mx-4" />
  </Modal>
</template>
