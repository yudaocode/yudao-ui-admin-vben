<!-- 物料产品新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type { MesMdItemRespVO, MesMdItemSaveReqVO } from '#/api/mes/md/item';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BarcodeBizTypeEnum } from '@vben/constants';

import { Button, Empty, message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { createItem, getItem, updateItem } from '#/api/mes/md/item';
import { $t } from '#/locales';
import { BarcodeDetail } from '#/views/mes/wm/barcode/components';

import { useFormSchema } from '../data';
import ItemBatchConfigForm from './item-batch-config-form.vue';
import ProductBomForm from './product-bom-form.vue';
import ProductSipForm from './product-sip-form.vue';
import ProductSopForm from './product-sop-form.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const subTabsName = ref('bom'); // 当前子表页签
const isDetail = computed(() => formType.value === 'detail'); // 是否查看模式
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看物料/产品';
  }
  return formType.value === 'update' ? '编辑物料/产品' : '新增物料/产品';
});
const formData = ref<Partial<MesMdItemRespVO>>();
const currentItemOrProduct = computed(
  () => formData.value?.itemOrProduct || '',
); // 当前物料/产品标识
const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>();
const itemTabItems = computed(() => [
  { key: 'bom', label: 'BOM 组成' },
  ...(formData.value?.batchFlag ? [{ key: 'batch', label: '批次属性' }] : []),
  { key: 'substitute', label: '替代品' },
  { key: 'sip', label: 'SIP' },
  { key: 'sop', label: 'SOP' },
]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: [],
  handleValuesChange(values) {
    if (formData.value) {
      formData.value.batchFlag = values.batchFlag;
      formData.value.itemOrProduct = values.itemOrProduct;
    }
  },
  showDefaultActions: false,
});

/** 查看物料条码 */
function handleBarcode() {
  if (!formData.value?.id) {
    return;
  }
  barcodeDetailRef.value?.openByBusiness(
    formData.value.id,
    BarcodeBizTypeEnum.ITEM,
    formData.value.code,
    formData.value.name,
  );
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (isDetail.value) {
      await modalApi.close();
      return;
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesMdItemSaveReqVO;
      // 提交请求
      if (formType.value === 'create') {
        const id = await createItem(data);
        formData.value = { ...data, id } as MesMdItemRespVO;
        await formApi.setFieldValue('id', id);
        formType.value = 'update';
        message.success($t('ui.actionMessage.operationSuccess'));
      } else {
        await updateItem(data);
        formData.value = { ...formData.value, ...data } as MesMdItemRespVO;
        message.success($t('ui.actionMessage.operationSuccess'));
      }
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
    subTabsName.value = 'bom';
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(data.formType, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getItem(data.id);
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
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4" />
    <Tabs
      v-if="formType !== 'create' && formData?.id"
      v-model:active-key="subTabsName"
      :items="itemTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <ProductBomForm
          v-if="item.key === 'bom'"
          :form-type="formType"
          :item-id="formData.id"
        />
        <ItemBatchConfigForm
          v-else-if="item.key === 'batch'"
          :form-type="formType"
          :item-id="formData.id"
          :item-or-product="currentItemOrProduct"
        />
        <Empty
          v-else-if="item.key === 'substitute'"
          description="替代品（待实现）"
        />
        <ProductSipForm
          v-else-if="item.key === 'sip'"
          :form-type="formType"
          :item-id="formData.id"
        />
        <ProductSopForm
          v-else-if="item.key === 'sop'"
          :form-type="formType"
          :item-id="formData.id"
        />
      </template>
    </Tabs>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <Button
          v-if="isDetail && formData?.id"
          type="primary"
          @click="handleBarcode"
        >
          查看条码
        </Button>
      </div>
    </template>
    <BarcodeDetail ref="barcodeDetailRef" />
  </Modal>
</template>
