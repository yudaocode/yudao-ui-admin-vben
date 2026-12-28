<!-- 长期记忆编辑表单 -->
<script lang="ts" setup>
import type { AiAgentMemoryRespVO } from '#/api/ai/memory';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getMemory, updateMemory } from '#/api/ai/memory';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

defineOptions({ name: 'AiMemoryForm' });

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
      // 提交请求：归属与归档进度由服务端维护
      const data = (await formApi.getValues()) as Pick<
        AiAgentMemoryRespVO,
        'content' | 'id'
      >;
      await updateMemory({ id: data.id, content: data.content });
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
      return;
    }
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
