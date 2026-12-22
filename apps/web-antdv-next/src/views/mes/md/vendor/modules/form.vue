<!-- 供应商新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesMdVendorRespVO,
  MesMdVendorSaveReqVO,
} from '#/api/mes/md/vendor';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { createVendor, getVendor, updateVendor } from '#/api/mes/md/vendor';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import VendorItemReceiptLineList from './item-receipt-line-list.vue';
import VendorItemReceiptList from './item-receipt-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const subTabsName = ref('itemReceiptLine'); // 当前子表页签
const vendorTabItems = [
  { key: 'itemReceiptLine', label: '物料清单' },
  { key: 'itemReceipt', label: '采购记录' },
];
const isDetail = computed(() => formType.value === 'detail'); // 是否查看模式
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看供应商';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}供应商`;
});
const formData = ref<Partial<MesMdVendorRespVO>>();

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
  showDefaultActions: false,
});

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
      const data = (await formApi.getValues()) as MesMdVendorSaveReqVO;
      // 提交请求
      await (formData.value?.id ? updateVendor(data) : createVendor(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    subTabsName.value = 'itemReceiptLine';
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
      formData.value = await getVendor(data.id);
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
      :items="vendorTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <VendorItemReceiptLineList
          v-if="item.key === 'itemReceiptLine'"
          :vendor-id="formData.id"
        />
        <VendorItemReceiptList
          v-else-if="item.key === 'itemReceipt'"
          :vendor-id="formData.id"
        />
      </template>
    </Tabs>
  </Modal>
</template>
