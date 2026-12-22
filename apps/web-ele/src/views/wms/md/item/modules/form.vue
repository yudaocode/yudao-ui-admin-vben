<!-- 商品新增和编辑表单 -->
<script lang="ts" setup>
import type { WmsItemRespVO, WmsItemSaveReqVO } from '#/api/wms/md/item';

import { computed, nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createItem, getItem, updateItem } from '#/api/wms/md/item';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import SkuForm from './sku-form.vue';

defineOptions({ name: 'WmsItemForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}商品`);
const formData = ref<Partial<WmsItemRespVO>>();
const skuFormRef = ref<InstanceType<typeof SkuForm>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 88,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
});

/** 重置商品规格 */
async function resetSkuForm(item?: Partial<WmsItemRespVO>) {
  await nextTick();
  await skuFormRef.value?.setRows(item?.skus);
}

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    if (!skuFormRef.value) {
      return;
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    try {
      skuFormRef.value.validate();
    } catch (error) {
      ElMessage.warning((error as Error).message);
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as WmsItemSaveReqVO;
      data.skus = skuFormRef.value?.getRows() || [];
      await (formData.value?.id ? updateItem(data) : createItem(data));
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
    formApi.setState({ schema: useFormSchema(formApi) });
    await resetSkuForm();
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getItem(data.id);
      await formApi.setValues(formData.value);
      await resetSkuForm(formData.value);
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
  <Modal :title="title" class="w-3/4">
    <Form class="mx-4" />
    <SkuForm ref="skuFormRef" class="mx-4 mt-4" />
  </Modal>
</template>
