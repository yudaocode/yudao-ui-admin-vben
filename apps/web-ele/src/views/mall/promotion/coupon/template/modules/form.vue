<!-- 优惠券模板新增和编辑表单 -->
<script lang="ts" setup>
import type { CouponTemplateRespVO } from '#/api/mall/promotion/coupon/coupon-template';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  CouponTemplateTakeTypeEnum,
  PromotionProductScopeEnum,
} from '@vben/constants';
import {
  discountToPercent,
  fenToYuan,
  percentToDiscount,
  yuanToFen,
} from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createCouponTemplate,
  getCouponTemplate,
  updateCouponTemplate,
} from '#/api/mall/promotion/coupon/coupon-template';
import { $t } from '#/locales';
import { ProductCategorySelect } from '#/views/mall/product/category/components';
import { SpuShowcase } from '#/views/mall/product/spu/components';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}优惠券模板`,
);
const formData = ref<
  Partial<CouponTemplateRespVO> & {
    productCategoryIds?: number | number[];
    productSpuIds?: number[];
  }
>({});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 同步插槽的选择，包括清空后的值
    await formApi.setFieldValue('productSpuIds', formData.value.productSpuIds);
    await formApi.setFieldValue(
      'productCategoryIds',
      formData.value.productCategoryIds,
    );
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const formValues = (await formApi.getValues()) as any;
      const data = await processSubmitData(formValues);
      await (formData.value?.id
        ? updateCouponTemplate(data)
        : createCouponTemplate(data));
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = {};
      return;
    }
    const data = modalApi.getData() as CouponTemplateRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getCouponTemplate(data.id);
      switch (formData.value.productScope) {
        case PromotionProductScopeEnum.CATEGORY.scope: {
          formData.value.productCategoryIds =
            formData.value.productScopeValues?.[0];
          break;
        }
        case PromotionProductScopeEnum.SPU.scope: {
          formData.value.productSpuIds = formData.value.productScopeValues;
          break;
        }
      }
      const processedData = await processLoadData(formData.value as any);
      // 设置到表单
      await formApi.setValues(processedData);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 处理提交数据 */
async function processSubmitData(
  formValues: any,
): Promise<CouponTemplateRespVO> {
  let productScopeValues: number[] = [];
  switch (formValues.productScope) {
    case PromotionProductScopeEnum.CATEGORY.scope: {
      productScopeValues = [formValues.productCategoryIds];
      break;
    }
    case PromotionProductScopeEnum.SPU.scope: {
      productScopeValues = formValues.productSpuIds;
      break;
    }
  }
  return {
    ...formValues,
    productScopeValues,
    // 金额转换：元转分
    discountPrice: yuanToFen(formValues.discountPrice),
    discountPercent:
      formValues.discountPercent === undefined
        ? undefined
        : discountToPercent(formValues.discountPercent),
    discountLimitPrice: yuanToFen(formValues.discountLimitPrice),
    usePrice: yuanToFen(formValues.usePrice),
    // 处理有效期时间
    validStartTime:
      formValues.validTimes && formValues.validTimes.length === 2
        ? formValues.validTimes[0]
        : undefined,
    validEndTime:
      formValues.validTimes && formValues.validTimes.length === 2
        ? formValues.validTimes[1]
        : undefined,
    // 处理发放数量和限领数量
    totalCount:
      formValues.takeType === CouponTemplateTakeTypeEnum.USER.type
        ? formValues.totalCount
        : -1,
    takeLimitCount:
      formValues.takeType === CouponTemplateTakeTypeEnum.USER.type
        ? formValues.takeLimitCount
        : -1,
  };
}

/** 处理加载的数据 */
async function processLoadData(data: CouponTemplateRespVO): Promise<any> {
  return {
    ...data,
    // 金额转换：分转元
    discountPrice: fenToYuan(data.discountPrice),
    discountPercent:
      data.discountPercent === undefined
        ? undefined
        : percentToDiscount(data.discountPercent),
    discountLimitPrice: fenToYuan(data.discountLimitPrice),
    usePrice: fenToYuan(data.usePrice),
    // 处理有效期时间
    validTimes:
      data.validStartTime && data.validEndTime
        ? [data.validStartTime, data.validEndTime]
        : [],
  };
}
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4">
      <!-- 自定义插槽：商品选择 -->
      <template #productSpuIds>
        <SpuShowcase v-model="formData.productSpuIds" />
      </template>
      <!-- 自定义插槽：分类选择 -->
      <template #productCategoryIds>
        <ProductCategorySelect v-model="formData.productCategoryIds" />
      </template>
    </Form>
  </Modal>
</template>
