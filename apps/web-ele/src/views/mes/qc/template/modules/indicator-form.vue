<!-- 质检方案指标项新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesQcTemplateIndicatorRespVO,
  MesQcTemplateIndicatorSaveReqVO,
} from '#/api/mes/qc/template/indicator';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createTemplateIndicator,
  getTemplateIndicator,
  updateTemplateIndicator,
} from '#/api/mes/qc/template/indicator';
import { $t } from '#/locales';

import { useIndicatorFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}指标项`);
const formData = ref<Partial<MesQcTemplateIndicatorRespVO>>();
const templateId = ref<number>(); // 当前所属质检方案编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useIndicatorFormSchema(),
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
      const data =
        (await formApi.getValues()) as MesQcTemplateIndicatorSaveReqVO;
      data.templateId = templateId.value as number;
      // 提交请求
      await (formData.value?.id
        ? updateTemplateIndicator(data)
        : createTemplateIndicator(data));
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
    const data = modalApi.getData() as MesQcTemplateIndicatorRespVO & {
      templateId: number;
    };
    templateId.value = data.templateId;
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getTemplateIndicator(data.id);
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
