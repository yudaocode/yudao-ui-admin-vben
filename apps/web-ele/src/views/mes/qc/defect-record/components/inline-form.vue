<!-- 缺陷记录新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesQcDefectRecordRespVO,
  MesQcDefectRecordSaveReqVO,
} from '#/api/mes/qc/defect-record';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDefectRecord,
  getDefectRecord,
  updateDefectRecord,
} from '#/api/mes/qc/defect-record';
import { $t } from '#/locales';

import { useDefectRecordInlineFormSchema } from './data';

interface CtxData {
  id?: number;
  lineId: number;
  qcId: number;
  qcType: number;
}

defineOptions({ name: 'DefectRecordInlineForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}缺陷记录`);
const formData = ref<MesQcDefectRecordRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 90,
  },
  layout: 'horizontal',
  schema: useDefectRecordInlineFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!formData.value) {
      return;
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const values = (await formApi.getValues()) as MesQcDefectRecordSaveReqVO;
      const payload: MesQcDefectRecordSaveReqVO = {
        ...values,
        lineId: formData.value.lineId,
        qcId: formData.value.qcId,
        qcType: formData.value.qcType,
      };
      // 提交请求
      if (formData.value.id) {
        await updateDefectRecord({ ...payload, id: formData.value.id });
        ElMessage.success($t('ui.actionMessage.operationSuccess'));
      } else {
        await createDefectRecord(payload);
        ElMessage.success($t('ui.actionMessage.operationSuccess'));
      }
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as CtxData;
    if (!data.id) {
      // 新增：保留来自父级的上下文，并默认数量为 1
      formData.value = {
        lineId: data.lineId,
        qcId: data.qcId,
        qcType: data.qcType,
      } as MesQcDefectRecordRespVO;
      await formApi.setValues({ quantity: 1 });
      return;
    }
    formData.value = { id: data.id } as MesQcDefectRecordRespVO;
    modalApi.lock();
    try {
      formData.value = await getDefectRecord(data.id);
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
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
