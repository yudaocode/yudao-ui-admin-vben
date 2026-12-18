<script lang="ts" setup>
import type { HrmPerformancePlanScope } from '#/api/hrm/performance/plan';
import type { DeptSimpleRespVO } from '#/api/system/dept';

import { computed, onMounted, ref } from 'vue';

import {
  HRM_EMPLOYEE_NON_FORMAL_STATUSES,
  HrmEmployeeStatus,
  HrmEmployeeType,
  HrmPerformancePlanScopeType,
} from '@vben/constants';
import { handleTree } from '@vben/utils';

import { Button, Select, TreeSelect } from 'ant-design-vue';

import { getSimpleDeptList } from '#/api/system/dept';
import { HrmEmployeeMultiSelect } from '#/views/hrm/employee/components';

defineOptions({ name: 'HrmPerformancePlanScopeForm' });

const props = withDefaults(defineProps<{ disabled?: boolean }>(), {
  disabled: false,
});

const model = defineModel<HrmPerformancePlanScope[]>({
  required: true,
});

const deptTree = ref<DeptSimpleRespVO[]>([]);

const hasEmployeeDeptScope = computed(() =>
  model.value.some(
    (scope) => scope.type === HrmPerformancePlanScopeType.EMPLOYEE_DEPT,
  ),
);

/** 创建考核范围 */
function createScope(
  type: number = HrmPerformancePlanScopeType.EMPLOYEE_DEPT,
): HrmPerformancePlanScope {
  return type === HrmPerformancePlanScopeType.EMPLOYEE_DEPT
    ? { type, employeeIds: [], deptIds: [] }
    : { type, employeeType: HrmEmployeeType.FORMAL, employeeStatuses: [] };
}

/** 添加考核范围 */
function addScope() {
  if ((model.value?.length || 0) >= 3) {
    return;
  }
  const type = hasEmployeeDeptScope.value
    ? HrmPerformancePlanScopeType.EMPLOYMENT
    : HrmPerformancePlanScopeType.EMPLOYEE_DEPT;
  model.value = [...model.value, createScope(type)];
}

/** 删除考核范围 */
function removeScope(index: number) {
  if ((model.value?.length || 0) <= 1) {
    return;
  }
  model.value = model.value.filter((_, scopeIndex) => scopeIndex !== index);
}

/** 切换考核范围类型 */
function handleScopeTypeChange(scope: HrmPerformancePlanScope) {
  const replacement = createScope(scope.type);
  const index = model.value.indexOf(scope);
  if (index !== -1) {
    model.value.splice(index, 1, replacement);
  }
}

/** 切换员工类型 */
function handleEmployTypeChange(scope: HrmPerformancePlanScope) {
  scope.employeeStatuses = [];
}

/** 获取员工状态选项 */
function getEmployeeStatusOptions(employType?: number) {
  if (employType === HrmEmployeeType.INFORMAL) {
    const labelMap: Record<number, string> = {
      [HrmEmployeeStatus.INTERN]: '实习',
      [HrmEmployeeStatus.PART_TIME]: '兼职',
      [HrmEmployeeStatus.LABOR]: '劳务',
      [HrmEmployeeStatus.CONSULTANT]: '顾问',
      [HrmEmployeeStatus.REHIRE]: '返聘',
      [HrmEmployeeStatus.OUTSOURCE]: '外包',
    };
    return HRM_EMPLOYEE_NON_FORMAL_STATUSES.map((value) => ({
      value,
      label: labelMap[value],
    }));
  }
  return [
    { label: '正式', value: HrmEmployeeStatus.REGULAR },
    { label: '试用', value: HrmEmployeeStatus.PROBATION },
  ];
}

/** 初始化 */
onMounted(async () => {
  deptTree.value = handleTree(await getSimpleDeptList());
});
</script>

<template>
  <div class="w-full space-y-3">
    <div
      v-for="(scope, index) in model"
      :key="index"
      class="flex flex-wrap items-center gap-3"
    >
      <div class="w-[150px] shrink-0">
        <Select
          v-model:value="scope.type"
          :disabled="disabled"
          :options="[
            {
              label: '员工部门',
              value: HrmPerformancePlanScopeType.EMPLOYEE_DEPT,
              disabled:
                hasEmployeeDeptScope &&
                scope.type !== HrmPerformancePlanScopeType.EMPLOYEE_DEPT,
            },
            {
              label: '聘用形式',
              value: HrmPerformancePlanScopeType.EMPLOYMENT,
            },
          ]"
          class="w-full"
          placeholder="请选择范围类型"
          @change="handleScopeTypeChange(scope)"
        />
      </div>
      <template v-if="scope.type === HrmPerformancePlanScopeType.EMPLOYEE_DEPT">
        <div class="w-[280px] shrink-0">
          <HrmEmployeeMultiSelect
            v-model="scope.employeeIds"
            :disabled="disabled"
            placeholder="请选择员工"
            title="选择员工"
          />
        </div>
        <div class="w-[280px] shrink-0">
          <TreeSelect
            v-model:value="scope.deptIds"
            :disabled="disabled"
            :field-names="{ label: 'name', value: 'id', children: 'children' }"
            :tree-data="deptTree"
            allow-clear
            class="w-full"
            multiple
            placeholder="请选择部门"
            show-search
            tree-node-filter-prop="name"
            tree-default-expand-all
          />
        </div>
      </template>
      <template v-else>
        <div class="w-[280px] shrink-0">
          <Select
            v-model:value="scope.employeeType"
            :disabled="disabled"
            :options="[
              { label: '正式', value: HrmEmployeeType.FORMAL },
              { label: '非正式', value: HrmEmployeeType.INFORMAL },
            ]"
            class="w-full"
            placeholder="请选择聘用形式"
            @change="handleEmployTypeChange(scope)"
          />
        </div>
        <div class="w-[280px] shrink-0">
          <Select
            v-model:value="scope.employeeStatuses"
            :disabled="disabled"
            :options="getEmployeeStatusOptions(scope.employeeType)"
            class="w-full"
            mode="multiple"
            placeholder="请选择员工状态"
          />
        </div>
      </template>
      <Button
        :disabled="disabled || model.length <= 1"
        class="shrink-0"
        danger
        title="删除考核范围"
        type="link"
        @click="removeScope(index)"
      >
        删除
      </Button>
    </div>
    <Button :disabled="disabled || model.length >= 3" @click="addScope">
      新增考核范围
    </Button>
  </div>
</template>
