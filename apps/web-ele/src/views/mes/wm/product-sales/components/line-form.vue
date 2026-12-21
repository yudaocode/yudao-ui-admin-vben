<!-- 销售出库单行新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmProductSalesLineRespVO,
  MesWmProductSalesLineSaveReqVO,
} from '#/api/mes/wm/product-sales/line';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createProductSalesLine,
  getProductSalesLine,
  updateProductSalesLine,
} from '#/api/mes/wm/product-sales/line';
import { $t } from '#/locales';

import { useLineFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}销售出库单行`,
);
const formData = ref<Partial<MesWmProductSalesLineRespVO>>();
const salesId = ref<number>(); // 所属出库单编号
const noticeId = ref<number>(); // 所属发货通知单编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data =
        (await formApi.getValues()) as MesWmProductSalesLineSaveReqVO;
      data.salesId = salesId.value as number;
      await (formData.value?.id
        ? updateProductSalesLine({ ...data, id: formData.value.id })
        : createProductSalesLine(data));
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
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as {
      id?: number;
      noticeId?: number;
      salesId: number;
    };
    salesId.value = data.salesId;
    noticeId.value = data.noticeId;
    formApi.setState({ schema: useLineFormSchema(!!data.noticeId, formApi) });
    if (data.noticeId) {
      await formApi.setFieldValue('noticeId', data.noticeId);
    }
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getProductSalesLine(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      await formApi.setValues({ ...formData.value, noticeId: noticeId.value });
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
