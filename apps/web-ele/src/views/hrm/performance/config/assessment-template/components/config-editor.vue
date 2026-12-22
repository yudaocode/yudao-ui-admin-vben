<script lang="ts" setup>
import type {
  HrmPerformanceAssessmentTemplateConfig,
  HrmPerformanceAssessmentTemplateDimension,
} from '#/api/hrm/performance/config/assessment-template';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  DICT_TYPE,
  HrmPerformanceQuotaType,
  HrmPerformanceUpperLimitType,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import {
  ElAlert,
  ElButton,
  ElCol,
  ElEmpty,
  ElInputNumber,
  ElMessage,
  ElRow,
  ElSelect,
  ElTag,
} from 'element-plus';

import {
  averageWeights,
  getQuotaWeightTotal,
  isHundred,
  validateAssessmentConfig,
} from '#/views/hrm/utils';

import DimensionForm from '../modules/dimension-form.vue';
import QuotaGrid from './quota-grid.vue';

defineOptions({ name: 'HrmPerformanceAssessmentConfigEditor' });

const props = withDefaults(
  defineProps<{
    disabled?: boolean;
    propPrefix?: string;
    showDimensions?: boolean;
    targetValueReadonly?: boolean; // 默认目标值是否只读：计划中以考核模板为准
  }>(),
  {
    disabled: false,
    propPrefix: '',
    showDimensions: true,
    targetValueReadonly: false,
  },
);

const model = defineModel<HrmPerformanceAssessmentTemplateConfig>({
  required: true,
});

const currentDimensionIndex = ref<number>();
const [DimensionModal, dimensionModalApi] = useVbenModal({
  connectedComponent: DimensionForm,
  destroyOnClose: true,
});

const dimensionWeightTotal = computed(() =>
  Number(
    (model.value.dimensions || [])
      .reduce((total, dimension) => total + Number(dimension.weight || 0), 0)
      .toFixed(2),
  ),
);

const scoreCalculationOptions = getIntDictOptions(
  DICT_TYPE.HRM_PERFORMANCE_SCORE_CALCULATION,
);

/** 校验考核配置 */
function validate() {
  const errorMessage = validateAssessmentConfig(model.value);
  if (errorMessage) {
    ElMessage.warning(errorMessage);
    return false;
  }
  return true;
}

/** 格式化指标类型 */
function formatQuotaType(quotaType?: number) {
  return quotaType === HrmPerformanceQuotaType.BEHAVIOR
    ? '行为态度指标'
    : '业绩指标';
}

/** 打开考核维度表单弹窗 */
function openDimensionForm(index?: number) {
  currentDimensionIndex.value = index;
  dimensionModalApi
    .setData(index === undefined ? undefined : model.value.dimensions?.[index])
    .open();
}

/** 保存考核维度 */
function handleDimensionConfirm(
  dimension: HrmPerformanceAssessmentTemplateDimension,
) {
  model.value.dimensions ||= [];
  if (currentDimensionIndex.value === undefined) {
    model.value.dimensions.push(dimension);
    return;
  }
  model.value.dimensions.splice(currentDimensionIndex.value, 1, dimension);
}

/** 删除考核维度 */
function removeDimension(index: number) {
  model.value.dimensions?.splice(index, 1);
}

/** 平均分配维度权重 */
function averageDimensionWeight() {
  const dimensions = model.value.dimensions || [];
  const weights = averageWeights(dimensions.length);
  dimensions.forEach((dimension, index) => {
    dimension.weight = weights[index];
  });
}

defineExpose({ validate });
</script>

<template>
  <ElRow :gutter="20">
    <ElCol :span="8">
      <div class="mb-4">
        <div class="mb-1 text-sm">总分计算</div>
        <ElSelect
          v-model="model.scoreCalculation"
          :disabled="props.disabled"
          :options="scoreCalculationOptions"
          class="w-full"
          placeholder="请选择"
        />
      </div>
    </ElCol>
    <ElCol :span="8">
      <div class="mb-4">
        <div class="mb-1 text-sm">评分上限类型</div>
        <ElSelect
          v-model="model.upperLimitType"
          :disabled="props.disabled"
          class="w-full"
          placeholder="请选择"
          :options="[
            { label: '统一上限', value: HrmPerformanceUpperLimitType.UNIFIED },
          ]"
        />
      </div>
    </ElCol>
    <ElCol :span="8">
      <div class="mb-4">
        <div class="mb-1 text-sm">评分上限</div>
        <ElInputNumber
          v-model="model.upperLimitScore"
          :disabled="props.disabled"
          :min="0"
          :precision="2"
          class="w-full"
          placeholder="请输入评分上限"
        />
      </div>
    </ElCol>
  </ElRow>
  <ElAlert
    :style="{ marginBottom: '16px' }"
    message="总分 = 评分 × 维度权重 × 指标权重，再累加；维度权重合计须为 100%，不可编辑维度的指标权重合计须为 100%，可编辑维度不可超过 100%。"
    show-icon
    type="info"
  />
  <ElAlert
    :style="{ marginBottom: '16px' }"
    :title="`完成率指标得分 = min(实际值 ÷ 目标值, 1) × 评分上限，由系统计算；目标值、实际值须为纯数字。系统制定指标或不可编辑维度的完成率指标必须配置默认目标值。${props.targetValueReadonly ? '计划中的默认目标值仅供查看，如需修改请调整考核模板。' : ''}`"
    show-icon
    type="info"
  />

  <slot name="after-score-config"></slot>

  <template v-if="props.showDimensions">
    <div class="mb-3 flex items-center justify-between">
      <div>
        <span class="font-semibold">考核维度</span>
        <span class="ml-4 text-sm text-gray-500">
          当前维度权重合计：
          <span
            :class="
              !model.dimensions?.length
                ? 'text-gray-500'
                : isHundred(dimensionWeightTotal)
                  ? 'text-green-600'
                  : 'text-red-500'
            "
          >
            {{ model.dimensions?.length ? `${dimensionWeightTotal}%` : '' }}
          </span>
        </span>
      </div>
      <div class="flex">
        <ElButton
          :disabled="props.disabled || !model.dimensions?.length"
          @click="averageDimensionWeight"
        >
          平均分配
        </ElButton>
        <ElButton
          :disabled="props.disabled"
          type="primary"
          @click="openDimensionForm()"
        >
          新增考核维度
        </ElButton>
      </div>
    </div>

    <ElEmpty v-if="!model.dimensions?.length" description="暂无考核维度" />
    <div
      v-for="(dimension, dimensionIndex) in model.dimensions"
      :key="dimensionIndex"
      class="mb-4 overflow-hidden rounded border"
    >
      <div
        class="flex items-center justify-between border-b bg-gray-50 px-4 py-3"
      >
        <div>
          <div class="flex items-center gap-3">
            <span class="font-semibold">{{ dimension.name }}</span>
            <ElTag>{{ formatQuotaType(dimension.quotaType) }}</ElTag>
            <span class="text-sm">
              维度权重
              <span class="text-orange-500">{{ dimension.weight || 0 }}%</span>
            </span>
            <ElTag v-if="dimension.allowEdit" color="success">
              允许员工填写
            </ElTag>
          </div>
          <div v-if="dimension.remark" class="mt-1 text-xs text-gray-500">
            {{ dimension.remark }}
          </div>
        </div>
        <div class="shrink-0">
          <ElButton
            :disabled="props.disabled"
            link
            @click="openDimensionForm(dimensionIndex)"
          >
            编辑
          </ElButton>
          <ElButton
            :disabled="props.disabled"
            danger
            link
            @click="removeDimension(dimensionIndex)"
          >
            删除
          </ElButton>
        </div>
      </div>
      <div class="p-4">
        <div class="mb-3">
          <span class="text-sm text-gray-500">
            指标权重合计：
            <span
              :class="
                isHundred(getQuotaWeightTotal(dimension))
                  ? 'text-green-600'
                  : 'text-red-500'
              "
            >
              {{ getQuotaWeightTotal(dimension) }}%
            </span>
          </span>
        </div>
        <QuotaGrid
          v-model="dimension.quotas"
          :disabled="props.disabled"
          :target-value-readonly="props.targetValueReadonly"
        />
      </div>
    </div>
    <DimensionModal @confirm="handleDimensionConfirm" />
  </template>
</template>
