<!-- 商机新增和编辑表单 -->
<script lang="ts" setup>
import type {
  CrmBusinessRespVO,
  CrmBusinessSaveReqVO,
} from '#/api/crm/business';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';
import { multiplyAmount, percentToRatio } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createBusiness,
  getBusiness,
  updateBusiness,
} from '#/api/crm/business';
import { $t } from '#/locales';
import { ProductEditTable } from '#/views/crm/product/components';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}商机`);
const formData = ref<Partial<CrmBusinessRespVO>>();
const customerLocked = ref(false); // 带客户编号新增时，锁定客户选择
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

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 120,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'vertical',
  schema: useFormSchema(customerLocked),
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
      const data = (await formApi.getValues()) as CrmBusinessSaveReqVO;
      data.products = formData.value?.products;
      await (formData.value?.id ? updateBusiness(data) : createBusiness(data));
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      customerLocked.value = false;
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as CrmBusinessRespVO;
    customerLocked.value = !data?.id && !!data?.customerId;
    if (!data || !data.id) {
      await formApi.setValues(data ?? {});
      return;
    }
    modalApi.lock();
    try {
      formData.value = data.id ? await getBusiness(data.id) : data;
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
          :biz-type="BizTypeEnum.CRM_BUSINESS"
          @update:products="handleUpdateProducts"
        />
      </template>
    </Form>
  </Modal>
</template>
