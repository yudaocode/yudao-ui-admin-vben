<!-- SN 码生成表单 -->
<script lang="ts" setup>
import type { MesWmSnGenerateReqVO } from '#/api/mes/wm/sn';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { generateSnCodes } from '#/api/mes/wm/sn';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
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
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesWmSnGenerateReqVO;
      // 提交请求
      await generateSnCodes(data);
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success('生成成功');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    await formApi.reset();
    await formApi.setValues({ count: 100 });
  },
});
</script>

<template>
  <Modal :title="$t('ui.actionTitle.create', ['SN 码'])" class="w-1/2">
    <Form class="mx-4" />
  </Modal>
</template>
