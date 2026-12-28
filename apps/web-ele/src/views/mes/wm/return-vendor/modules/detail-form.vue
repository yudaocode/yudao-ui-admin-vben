<!-- 供应商退货单明细新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmReturnVendorDetailRespVO,
  MesWmReturnVendorDetailSaveReqVO,
} from '#/api/mes/wm/return-vendor/detail';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createReturnVendorDetail,
  getReturnVendorDetail,
  updateReturnVendorDetail,
} from '#/api/mes/wm/return-vendor/detail';
import { $t } from '#/locales';

import { useDetailFormSchema } from '../data';

const emit = defineEmits<{ success: [lineId: number] }>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}拣货明细`);
const formData = ref<Partial<MesWmReturnVendorDetailRespVO>>();
const returnId = ref<number>(); // 所属退货单编号
const lineId = ref<number>(); // 所属退货单行编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useDetailFormSchema(),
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
        (await formApi.getValues()) as MesWmReturnVendorDetailSaveReqVO;
      data.returnId = returnId.value as number;
      data.lineId = lineId.value as number;
      await (formData.value?.id
        ? updateReturnVendorDetail({ ...data, id: formData.value.id })
        : createReturnVendorDetail(data));
      // 关闭并提示
      await modalApi.close();
      emit('success', lineId.value!);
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
    formApi.setState({ schema: useDetailFormSchema(formApi) });
    const data = modalApi.getData() as {
      detailId?: number;
      itemId?: number;
      lineId: number;
      returnId: number;
    };
    returnId.value = data.returnId;
    lineId.value = data.lineId;
    if (data.detailId) {
      modalApi.lock();
      try {
        const detail = await getReturnVendorDetail(data.detailId);
        if (!detail) {
          ElMessage.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        formData.value = detail;
        await formApi.setValues(formData.value);
      } finally {
        modalApi.unlock();
      }
    } else if (data.itemId) {
      await formApi.setFieldValue('itemId', data.itemId);
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
  </Modal>
</template>
