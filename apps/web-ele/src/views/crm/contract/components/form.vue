<!-- 合同新增和编辑表单 -->
<script lang="ts" setup>
import type {
  CrmContractRespVO,
  CrmContractSaveReqVO,
} from '#/api/crm/contract';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';
import { multiplyAmount, percentToRatio } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { getBusiness } from '#/api/crm/business';
import {
  createContract,
  getContract,
  updateContract,
} from '#/api/crm/contract';
import { $t } from '#/locales';
import { ProductEditTable } from '#/views/crm/product/components';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}合同`);
const formData = ref<Partial<CrmContractRespVO>>();
const productFormRef = ref<InstanceType<typeof ProductEditTable>>();

/** 更新产品明细，并重新计算产品总金额和折扣后金额 */
async function handleUpdateProducts(products: any) {
  if (!formData.value) {
    formData.value = {};
  }
  formData.value.products = products;
  const totalProductPrice =
    products?.reduce(
      (prev: number, curr: any) => prev + (curr.totalPrice ?? 0),
      0,
    ) ?? 0;
  const { discountPercent } = await formApi.getValues();
  const discountPrice =
    discountPercent === null || discountPercent === undefined
      ? 0
      : multiplyAmount(totalProductPrice, percentToRatio(discountPercent));
  const totalPrice = totalProductPrice - (discountPrice ?? 0);
  await formApi.setFieldValue('totalProductPrice', totalProductPrice);
  await formApi.setFieldValue('totalPrice', totalPrice);
}

/** 切换客户时，清空商机、签约联系人和产品明细 */
async function handleCustomerChange() {
  await formApi.setValues({ businessId: undefined, signContactId: undefined });
  await handleUpdateProducts([]);
}

/** 切换商机时，带出该商机的产品明细 */
async function handleBusinessChange(id?: number) {
  if (!id) {
    await handleUpdateProducts([]);
    return;
  }
  const business = await getBusiness(id);
  const products = (business.products ?? []).map((product) => ({
    ...product,
    contractPrice: product.businessPrice,
  }));
  await handleUpdateProducts(products);
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'vertical',
  schema: useFormSchema({
    onCustomerChange: handleCustomerChange,
    onBusinessChange: handleBusinessChange,
  }),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const productForm = Array.isArray(productFormRef.value)
      ? productFormRef.value[0]
      : productFormRef.value;
    try {
      await productForm?.validate();
    } catch (error: any) {
      ElMessage.error(error.message || '产品明细校验失败');
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as CrmContractSaveReqVO;
      data.products = formData.value?.products;
      await (formData.value?.id ? updateContract(data) : createContract(data));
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
    const data = modalApi.getData() as CrmContractRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getContract(data.id);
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
  <Modal :title="title" class="w-1/2">
    <Form class="mx-4">
      <template #product="slotProps">
        <ProductEditTable
          ref="productFormRef"
          v-bind="slotProps.componentProps"
          class="w-full"
          :products="formData?.products ?? []"
          :biz-type="BizTypeEnum.CRM_CONTRACT"
          @update:products="handleUpdateProducts"
        />
      </template>
    </Form>
  </Modal>
</template>
