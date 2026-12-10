<script lang="ts" setup>
import type { AiMusicRespVO } from '#/api/ai1/creation/music';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { updateMyMusic } from '#/api/ai1/creation/music';
import { $t } from '#/locales';

import { useEditFormSchema } from '../data';

/** AI 音乐：修改名称与封面 */
defineOptions({ name: 'AiMusicEditForm' });

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 90,
  },
  layout: 'horizontal',
  schema: useEditFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    const values = await formApi.getValues();
    try {
      await updateMyMusic({
        id: values.id,
        title: (values.title || '').trim(),
        coverUrl: values.coverUrl,
      });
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
      return;
    }
    // 加载数据
    const data = modalApi.getData() as AiMusicRespVO;
    if (!data || !data.id) {
      return;
    }
    await formApi.setValues({
      id: data.id,
      title: data.title || '',
      coverUrl: data.coverUrl || '',
    });
    await formApi.clearValidation();
  },
});
</script>

<template>
  <Modal title="修改歌曲" class="w-[500px]">
    <Form class="mx-4" />
  </Modal>
</template>
