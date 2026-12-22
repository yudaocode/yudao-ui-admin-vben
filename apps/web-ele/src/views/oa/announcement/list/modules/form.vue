<!-- 公告新增和编辑表单 -->
<script lang="ts" setup>
import type {
  OaAnnouncementRespVO,
  OaAnnouncementSaveReqVO,
} from '#/api/oa/announcement';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createAnnouncement,
  getAnnouncement,
  updateAnnouncement,
} from '#/api/oa/announcement';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}公告`);
const formData = ref<OaAnnouncementRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 80,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = (await formApi.getValues()) as OaAnnouncementSaveReqVO;
      await (formData.value?.id
        ? updateAnnouncement(data)
        : createAnnouncement(data));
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
    const data = modalApi.getData() as OaAnnouncementRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getAnnouncement(data.id);
      // 设置到 values
      await formApi.setValues(formData.value);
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
  <Modal :title="title" class="w-2/3">
    <Form class="mx-4" />
  </Modal>
</template>
