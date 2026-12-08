<script lang="ts" setup>
import type {
  RewardActivityRespVO,
  RewardActivityRuleVO,
  RewardActivityUpdateReqVO,
} from '#/api/mall/promotion/reward/rewardActivity';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  PromotionConditionTypeEnum,
  PromotionProductScopeEnum,
} from '@vben/constants';
import { cloneDeep, convertToInteger, formatToFraction } from '@vben/utils';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createRewardActivity,
  getRewardActivity,
  updateRewardActivity,
} from '#/api/mall/promotion/reward/rewardActivity';
import { $t } from '#/locales';
import { ProductCategorySelect } from '#/views/mall/product/category/components';
import { SpuShowcase } from '#/views/mall/product/spu/components';

import { useFormSchema } from '../data';
import RewardRule from './reward-rule.vue';

const emit = defineEmits(['success']);

/** 表单数据：后端 VO + 仅前端使用的活动时间段、商品/分类选择 */
type RewardActivityFormData = Partial<RewardActivityUpdateReqVO> & {
  productCategoryIds?: number[];
  productSpuIds?: number[];
  startAndEndTime?: any[];
};

const createDefaultFormData = (): RewardActivityFormData => ({
  conditionType: PromotionConditionTypeEnum.PRICE.type,
  productScope: PromotionProductScopeEnum.ALL.scope,
  productScopeValues: [],
  productCategoryIds: [],
  productSpuIds: [],
  rules: [],
});

const formData = ref<RewardActivityFormData>(createDefaultFormData());
const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['满减送'])
    : $t('ui.actionTitle.create', ['满减送']);
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange(values, fieldsChanged) {
    if (fieldsChanged.includes('conditionType')) {
      formData.value.conditionType = values.conditionType;
    }
  },
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 在验证前同步 formData 中的值到表单中
    await formApi.setFieldValue('rules', formData.value.rules || []);
    // 同步商品/分类选择到表单，确保验证时能获取到值
    if (formData.value.productSpuIds) {
      await formApi.setFieldValue(
        'productSpuIds',
        formData.value.productSpuIds,
      );
    }
    if (formData.value.productCategoryIds) {
      await formApi.setFieldValue(
        'productCategoryIds',
        formData.value.productCategoryIds,
      );
    }
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    try {
      const values = await formApi.getValues();
      const data: Record<string, any> = {
        ...values,
        rules: formData.value.rules,
      };
      switch (data.productScope) {
        case PromotionProductScopeEnum.CATEGORY.scope: {
          data.productScopeValues = values.productCategoryIds;
          break;
        }
        case PromotionProductScopeEnum.SPU.scope: {
          data.productScopeValues = values.productSpuIds;
          break;
        }
        default: {
          data.productScopeValues = [];
        }
      }
      if (data.startAndEndTime && Array.isArray(data.startAndEndTime)) {
        data.startTime = data.startAndEndTime[0];
        data.endTime = data.startAndEndTime[1];
        delete data.startAndEndTime;
      }
      // 深拷贝 rules 避免修改原始数据
      const rules = cloneDeep(data.rules) as unknown as RewardActivityRuleVO[];
      rules.forEach((item: any) => {
        item.discountPrice = convertToInteger(item.discountPrice || 0);
        if (data.conditionType === PromotionConditionTypeEnum.PRICE.type) {
          item.limit = convertToInteger(item.limit || 0);
        }
      });
      data.rules = rules;
      await (data.id
        ? updateRewardActivity(data as RewardActivityUpdateReqVO)
        : createRewardActivity(data as RewardActivityUpdateReqVO));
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
      formData.value = createDefaultFormData();
      return;
    }
    // 加载数据
    const data = modalApi.getData() as RewardActivityRespVO;
    if (!data || !data.id) {
      formData.value = createDefaultFormData();
      await formApi.setValues(formData.value);
      return;
    }
    modalApi.lock();
    try {
      const result: RewardActivityFormData = {
        ...createDefaultFormData(),
        ...(await getRewardActivity(data.id)),
      };
      switch (result.productScope) {
        case PromotionProductScopeEnum.CATEGORY.scope: {
          result.productCategoryIds = result.productScopeValues;
          break;
        }
        case PromotionProductScopeEnum.SPU.scope: {
          result.productSpuIds = result.productScopeValues;
          break;
        }
      }
      result.startAndEndTime = [
        result.startTime ? String(result.startTime) : undefined,
        result.endTime ? String(result.endTime) : undefined,
      ] as any[];
      result.rules?.forEach((item: any) => {
        item.discountPrice = formatToFraction(item.discountPrice || 0);
        if (result.conditionType === PromotionConditionTypeEnum.PRICE.type) {
          item.limit = formatToFraction(item.limit || 0);
        }
      });
      formData.value = result;
      // 设置到 values
      await formApi.setValues(result);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-2/3">
    <Form class="mx-6">
      <!-- 自定义插槽：优惠规则 -->
      <template #rules>
        <RewardRule v-model="formData" />
      </template>
      <!-- 自定义插槽：商品选择 -->
      <template #productSpuIds>
        <SpuShowcase v-model="formData.productSpuIds" />
      </template>
      <!-- 自定义插槽：分类选择 -->
      <template #productCategoryIds>
        <ProductCategorySelect v-model="formData.productCategoryIds" multiple />
      </template>
    </Form>
  </Modal>
</template>
