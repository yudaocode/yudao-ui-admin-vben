<!-- 流转卡工序记录新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesProCardProcessRespVO,
  MesProCardProcessSaveReqVO,
} from '#/api/mes/pro/card/process';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createCardProcess,
  getCardProcess,
  updateCardProcess,
} from '#/api/mes/pro/card/process';
import { $t } from '#/locales';

import { useProcessFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}工序记录`);
const formData = ref<Partial<MesProCardProcessRespVO>>();
const cardId = ref<number>(); // 所属流转卡编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  layout: 'horizontal',
  schema: useProcessFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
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
      const data = (await formApi.getValues()) as MesProCardProcessSaveReqVO;
      data.cardId = cardId.value as number;
      // 提交请求
      await (formData.value?.id
        ? updateCardProcess({ ...data, id: formData.value.id })
        : createCardProcess(data));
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
    const data = modalApi.getData() as { cardId: number; id?: number };
    cardId.value = data.cardId;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getCardProcess(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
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
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
  </Modal>
</template>
