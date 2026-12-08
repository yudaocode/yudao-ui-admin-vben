<script lang="ts" setup>
import type { AiAgentMemoryRespVO } from '#/api/ai1/memory';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getMemory, updateMemory } from '#/api/ai1/memory';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

/** AI 长期记忆表单 */
defineOptions({ name: 'AiMemoryForm' });

const emit = defineEmits(['success']);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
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
    // 提交请求：只提交正文，归属与归档进度由服务端维护
    const data = (await formApi.getValues()) as Pick<
      AiAgentMemoryRespVO,
      'content' | 'id'
    >;
    try {
      await updateMemory({ id: data.id, content: data.content });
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
    const row = modalApi.getData() as AiAgentMemoryRespVO;
    if (!row?.id) {
      return;
    }
    modalApi.lock();
    try {
      const data = await getMemory(row.id);
      // 打开前已被删除
      if (!data) {
        ElMessage.warning('该记忆不存在或已被删除');
        await modalApi.close();
        return;
      }
      await formApi.setValues({ id: data.id, content: data.content });
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-[1000px]" title="修改长期记忆">
    <Form class="mx-4" />
  </Modal>
</template>
