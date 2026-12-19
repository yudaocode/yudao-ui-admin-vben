<!-- 工艺路线产品 BOM 新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesProRouteProductBomRespVO,
  MesProRouteProductBomSaveReqVO,
} from '#/api/mes/pro/route/product-bom';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createRouteProductBom,
  getRouteProductBom,
  updateRouteProductBom,
} from '#/api/mes/pro/route/product-bom';
import { $t } from '#/locales';

import { useRouteProductBomFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}BOM 物料`);
const formData = ref<Partial<MesProRouteProductBomRespVO>>();
const productId = ref<number>(0); // 当前产品物料编号，供 BOM 选择器筛选可用 BOM

/** MdProductBomSelect change 回调：把 BOM 物料编码/名称/规格/单位/默认用量回填到 form */
async function handleBomChange(bom?: any) {
  if (!bom) {
    return;
  }
  await formApi.setValues({
    itemCode: bom.bomItemCode,
    itemName: bom.bomItemName,
    quantity: bom.quantity ?? 1,
    specification: bom.specification,
    unitName: bom.unitName,
  });
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useRouteProductBomFormSchema(() => productId.value, handleBomChange),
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
        (await formApi.getValues()) as MesProRouteProductBomSaveReqVO;
      // 提交请求
      await (formData.value?.id
        ? updateRouteProductBom(data)
        : createRouteProductBom(data));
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
      processId: number;
      productId: number;
      routeId: number;
    };
    if (!data) {
      return;
    }
    productId.value = data.productId;
    if (!data.id) {
      // 新增时，给 routeId/processId/productId 兜底默认值
      await formApi.setValues({
        processId: data.processId,
        productId: data.productId,
        quantity: 1,
        routeId: data.routeId,
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getRouteProductBom(data.id);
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
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>
