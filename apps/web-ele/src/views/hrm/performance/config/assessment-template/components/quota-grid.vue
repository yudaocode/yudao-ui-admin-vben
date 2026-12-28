<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmPerformanceAssessmentTemplateQuota } from '#/api/hrm/performance/config/assessment-template';

import { nextTick, watch } from 'vue';

import { HrmPerformanceQuotaScoreType } from '@vben/constants';

import {
  ElButton,
  ElInput,
  ElInputNumber,
  ElOption,
  ElSelect,
} from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { averageWeights, isCompletionRateQuota } from '#/views/hrm/utils';

import { useQuotaGridColumns } from '../data';

defineOptions({ name: 'HrmPerformanceAssessmentQuotaGrid' });
const props = withDefaults(
  defineProps<{ disabled?: boolean; targetValueReadonly?: boolean }>(),
  {
    disabled: false,
    targetValueReadonly: false,
  },
);
const modelValue = defineModel<HrmPerformanceAssessmentTemplateQuota[]>({
  default: () => [],
});
const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useQuotaGridColumns(),
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<HrmPerformanceAssessmentTemplateQuota>,
});

watch(
  modelValue,
  async (quotas) => {
    await nextTick();
    await gridApi.grid.reloadData(quotas);
  },
  { immediate: true },
);

/** 添加考核指标 */
function addQuota() {
  modelValue.value = [
    ...modelValue.value,
    {
      name: '',
      illustrate: '',
      standard: '',
      weight: undefined,
      scoreType: HrmPerformanceQuotaScoreType.DIRECT_INPUT,
      targetValue: '',
    },
  ];
}

/** 删除考核指标 */
function removeQuota(row: HrmPerformanceAssessmentTemplateQuota) {
  modelValue.value = modelValue.value.filter((item) => item !== row);
}

/** 平均分配指标权重 */
function averageQuotaWeight() {
  const weights = averageWeights(modelValue.value.length);
  modelValue.value = modelValue.value.map((quota, index) => ({
    ...quota,
    weight: weights[index],
  }));
}
</script>

<template>
  <div class="w-full">
    <div class="mb-3 flex justify-end">
      <ElButton
        :disabled="props.disabled || modelValue.length === 0"
        @click="averageQuotaWeight"
      >
        平均分配
      </ElButton>
      <ElButton :disabled="props.disabled" @click="addQuota">
        新增指标项
      </ElButton>
    </div>
    <Grid class="w-full">
      <template #name="{ row }">
        <ElInput
          v-model="row.name"
          :disabled="props.disabled"
          :maxlength="50"
          placeholder="请输入指标名称"
        />
      </template>
      <template #illustrate="{ row }">
        <ElInput
          v-model="row.illustrate"
          type="textarea"
          :autosize="{ minRows: 1, maxRows: 3 }"
          :disabled="props.disabled"
          :maxlength="200"
          placeholder="请输入指标说明"
        />
      </template>
      <template #standard="{ row }">
        <ElInput
          v-model="row.standard"
          type="textarea"
          :autosize="{ minRows: 1, maxRows: 3 }"
          :disabled="props.disabled"
          :maxlength="200"
          placeholder="请输入考核标准"
        />
      </template>
      <template #weight="{ row }">
        <div class="flex items-center gap-1">
          <ElInputNumber
            v-model="row.weight"
            :controls="false"
            :disabled="props.disabled"
            :max="100"
            :min="0"
            :precision="2"
            class="w-full"
          /><span class="text-gray-500">%</span>
        </div>
      </template>
      <template #scoreType="{ row }">
        <ElSelect
          v-model="row.scoreType"
          :disabled="props.disabled"
          class="w-full"
        >
          <ElOption
            label="直接输入"
            :value="HrmPerformanceQuotaScoreType.DIRECT_INPUT"
          />
          <ElOption
            label="完成率"
            :value="HrmPerformanceQuotaScoreType.COMPLETION_RATE"
          />
        </ElSelect>
      </template>
      <template #targetValue="{ row }">
        <span v-if="props.targetValueReadonly">{{ row.targetValue }}</span>
        <ElInput
          v-else
          v-model="row.targetValue"
          :disabled="props.disabled"
          :maxlength="200"
          :placeholder="
            isCompletionRateQuota(row.scoreType) ? '大于 0 的数字' : '选填'
          "
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '删除',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              disabled: props.disabled,
              onClick: () => removeQuota(row),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
