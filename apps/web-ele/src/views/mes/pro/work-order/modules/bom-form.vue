<!-- 工单 BOM 新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesProWorkOrderBomRespVO,
  MesProWorkOrderBomSaveReqVO,
} from '#/api/mes/pro/work-order/bom';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createWorkOrderBom,
  getWorkOrderBom,
  updateWorkOrderBom,
} from '#/api/mes/pro/work-order/bom';
import { $t } from '#/locales';

import { useBomFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}BOM 物料`);
const formData = ref<Partial<MesProWorkOrderBomRespVO>>();
const workOrderId = ref<number>(); // 所属工单编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: [],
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
      const data = (await formApi.getValues()) as MesProWorkOrderBomSaveReqVO;
      data.workOrderId = workOrderId.value as number;
      // 提交请求
      await (formData.value?.id
        ? updateWorkOrderBom({ ...data, id: formData.value.id })
        : createWorkOrderBom(data));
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
      productId?: number;
      workOrderId: number;
    };
    workOrderId.value = data.workOrderId;
    formApi.setState({
      schema: useBomFormSchema(!data.id, data.productId, formApi),
    });
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getWorkOrderBom(data.id);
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
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
