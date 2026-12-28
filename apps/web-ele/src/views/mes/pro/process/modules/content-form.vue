<!-- 工序操作步骤新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesProProcessContentRespVO,
  MesProProcessContentSaveReqVO,
} from '#/api/mes/pro/process/content';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createProcessContent,
  getProcessContent,
  updateProcessContent,
} from '#/api/mes/pro/process/content';
import { $t } from '#/locales';

import { useContentFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}工序步骤`);
const formData = ref<Partial<MesProProcessContentRespVO>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useContentFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesProProcessContentSaveReqVO;
      // 提交请求
      await (formData.value?.id
        ? updateProcessContent(data)
        : createProcessContent(data));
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
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as {
      id?: number;
      maxSort?: number;
      processId: number;
    };
    if (!data?.id) {
      // 新增时，默认序号 = maxSort + 1
      await formApi.setValues({
        processId: data?.processId,
        sort: (data?.maxSort || 0) + 1,
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getProcessContent(data.id);
      await formApi.setValues(formData.value);
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
