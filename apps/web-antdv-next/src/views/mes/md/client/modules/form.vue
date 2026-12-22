<!-- 客户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesMdClientRespVO,
  MesMdClientSaveReqVO,
} from '#/api/mes/md/client';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { createClient, getClient, updateClient } from '#/api/mes/md/client';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import ClientProductSalesLineList from './product-sales-line-list.vue';
import ClientProductSalesList from './product-sales-list.vue';

const emit = defineEmits<{ success: [] }>();

const formType = ref<FormType>('create');
const subTabsName = ref('productSalesLine'); // 当前子表页签
const clientTabItems = [
  { key: 'productSalesLine', label: '产品清单' },
  { key: 'productSales', label: '销售记录' },
];
const isDetail = computed(() => formType.value === 'detail'); // 是否查看模式
const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看客户';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}客户`;
});
const formData = ref<Partial<MesMdClientRespVO>>();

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
      const data = (await formApi.getValues()) as MesMdClientSaveReqVO;
      // 提交请求
      await (formData.value?.id ? updateClient(data) : createClient(data));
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
    subTabsName.value = 'productSalesLine';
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
      formData.value = await getClient(data.id);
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
      :items="clientTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <ClientProductSalesLineList
          v-if="item.key === 'productSalesLine'"
          :client-id="formData.id"
        />
        <ClientProductSalesList
          v-else-if="item.key === 'productSales'"
          :client-id="formData.id"
        />
      </template>
    </Tabs>
  </Modal>
</template>
