<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmPerformancePlanHandlerStage } from '#/api/hrm/performance/plan';

import { nextTick, watch } from 'vue';

import {
  HrmPerformanceHandlerTypeOptions,
  HrmPerformanceRaterType,
} from '@vben/constants';

import { Button, Select } from 'ant-design-vue';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { EmployeeSelect } from '#/views/hrm/employee/components';
import { RaterLevelSelect } from '#/views/hrm/performance/components';

import { useHandlerStageGridColumns } from '../../data';

defineOptions({ name: 'HrmPerformancePlanHandlerStageForm' });

const props = withDefaults(defineProps<{ disabled?: boolean }>(), {
  disabled: false,
});

const model = defineModel<HrmPerformancePlanHandlerStage[]>({
  required: true,
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useHandlerStageGridColumns(),
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<any>,
});

/** 创建默认处理人 */
function createDefaultHandlerStage(): HrmPerformancePlanHandlerStage {
  return {
    type: HrmPerformanceRaterType.SUPERIOR,
    level: 1,
  };
}

/** 添加处理人 */
function addStage() {
  model.value = [...(model.value || []), createDefaultHandlerStage()];
}

/** 删除处理人 */
function removeStage(index: number) {
  if ((model.value?.length || 0) <= 1) {
    return;
  }
  model.value = model.value.filter((_, stageIndex) => stageIndex !== index);
}

/** 切换处理人类型 */
function handleHandlerTypeChange(stage: HrmPerformancePlanHandlerStage) {
  stage.level =
    stage.type === HrmPerformanceRaterType.SUPERIOR ||
    stage.type === HrmPerformanceRaterType.DEPT_LEADER
      ? 1
      : undefined;
  stage.employeeId = undefined;
}

watch(
  model,
  async (rows) => {
    await nextTick();
    await gridApi.grid.reloadData(rows || []);
  },
  { immediate: true },
);
</script>

<template>
  <div class="w-full">
    <Grid class="w-full">
      <template #type="{ row }">
        <Select
          v-model:value="row.type"
          :disabled="disabled"
          :options="[...HrmPerformanceHandlerTypeOptions]"
          class="w-full"
          placeholder="请选择处理人"
          @change="handleHandlerTypeChange(row)"
        />
      </template>
      <template #scope="{ row }">
        <RaterLevelSelect
          v-if="
            row.type === HrmPerformanceRaterType.SUPERIOR ||
            row.type === HrmPerformanceRaterType.DEPT_LEADER
          "
          v-model="row.level"
          :disabled="disabled"
          :rater-type="row.type"
        />
        <EmployeeSelect
          v-else
          v-model="row.employeeId"
          :disabled="disabled"
          placeholder="请选择处理员工"
        />
      </template>
      <template #actions="{ row }">
        <Button
          :disabled="disabled || (model?.length || 0) <= 1"
          danger
          title="删除处理节点"
          type="link"
          @click="removeStage(model.indexOf(row))"
        >
          删除
        </Button>
      </template>
    </Grid>
    <Button
      :disabled="disabled || (model?.length || 0) >= 3"
      class="mt-3"
      @click="addStage"
    >
      新增处理节点
    </Button>
  </div>
</template>
