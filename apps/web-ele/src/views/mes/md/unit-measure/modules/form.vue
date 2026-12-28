<!-- 计量单位新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesMdUnitMeasureRespVO,
  MesMdUnitMeasureSaveReqVO,
} from '#/api/mes/md/unit-measure';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createUnitMeasure,
  getUnitMeasure,
  updateUnitMeasure,
} from '#/api/mes/md/unit-measure';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}计量单位`);
const formData = ref<Partial<MesMdUnitMeasureRespVO>>();

const [Form, formApi] = useVbenForm<MesMdUnitMeasureSaveReqVO>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 140,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = await formApi.getValues();
      // 主单位不需要主单位编号和换算比例
      if (data.primaryFlag) {
        data.primaryId = undefined;
        data.changeRate = undefined;
      }
      // 提交请求
      await (formData.value?.id
        ? updateUnitMeasure(data)
        : createUnitMeasure(data));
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
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getUnitMeasure(data.id);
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
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>
