<!-- 当前时间条件配置组件 -->
<script setup lang="ts">
import type { IotSceneRuleTriggerCondition } from '#/api/iot/rule/scene';

import { computed, watch } from 'vue';

import { IotRuleSceneTriggerTimeOperatorEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { useVModel } from '@vueuse/core';
import {
  ElCol,
  ElDatePicker,
  ElFormItem,
  ElOption,
  ElRow,
  ElSelect,
  ElTag,
  ElTimePicker,
} from 'element-plus';

/** 当前时间条件配置组件 */
defineOptions({ name: 'CurrentTimeConditionConfig' });

const props = defineProps<{
  modelValue: IotSceneRuleTriggerCondition;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: IotSceneRuleTriggerCondition): void;
}>();

const condition = useVModel(props, 'modelValue', emit);

// 时间操作符选项
const timeOperatorOptions = [
  {
    value: IotRuleSceneTriggerTimeOperatorEnum.BEFORE_TIME.value,
    label: IotRuleSceneTriggerTimeOperatorEnum.BEFORE_TIME.name,
    icon: 'ep:arrow-left',
    iconClass: 'text-blue-500',
    tag: 'primary',
    category: '时间点',
  },
  {
    value: IotRuleSceneTriggerTimeOperatorEnum.AFTER_TIME.value,
    label: IotRuleSceneTriggerTimeOperatorEnum.AFTER_TIME.name,
    icon: 'ep:arrow-right',
    iconClass: 'text-green-500',
    tag: 'success',
    category: '时间点',
  },
  {
    value: IotRuleSceneTriggerTimeOperatorEnum.BETWEEN_TIME.value,
    label: IotRuleSceneTriggerTimeOperatorEnum.BETWEEN_TIME.name,
    icon: 'ep:sort',
    iconClass: 'text-orange-500',
    tag: 'warning',
    category: '时间段',
  },
  {
    value: IotRuleSceneTriggerTimeOperatorEnum.AT_TIME.value,
    label: IotRuleSceneTriggerTimeOperatorEnum.AT_TIME.name,
    icon: 'ep:position',
    iconClass: 'text-purple-500',
    tag: 'info',
    category: '时间点',
  },
  {
    value: IotRuleSceneTriggerTimeOperatorEnum.TODAY.value,
    label: IotRuleSceneTriggerTimeOperatorEnum.TODAY.name,
    icon: 'ep:calendar',
    iconClass: 'text-red-500',
    tag: 'danger',
    category: '日期',
  },
];

// 计算属性：是否需要时间输入
const needsTimeInput = computed(() => {
  const timeOnlyOperators = [
    IotRuleSceneTriggerTimeOperatorEnum.BEFORE_TIME.value,
    IotRuleSceneTriggerTimeOperatorEnum.AFTER_TIME.value,
    IotRuleSceneTriggerTimeOperatorEnum.BETWEEN_TIME.value,
    IotRuleSceneTriggerTimeOperatorEnum.AT_TIME.value,
  ];
  return timeOnlyOperators.includes(condition.value.operator as any);
});

/** 是否需要日期输入 ；当前仅支持时间 */
const needsDateInput = computed(() => {
  return false;
});

// 计算属性：是否需要第二个时间输入
const needsSecondTimeInput = computed(() => {
  return (
    condition.value.operator ===
    IotRuleSceneTriggerTimeOperatorEnum.BETWEEN_TIME.value
  );
});

// 计算属性：从 param 中解析时间值
const timeValue = computed(() => {
  if (!condition.value.param) return '';
  const params = condition.value.param.split(',');
  return params[0] || '';
});

// 计算属性：从 param 中解析第二个时间值
const timeValue2 = computed(() => {
  if (!condition.value.param) return '';
  const params = condition.value.param.split(',');
  return params[1] || '';
});

/**
 * 更新条件字段
 * @param field 字段名
 * @param value 字段值
 */
function updateConditionField(field: any, value: any) {
  Object.assign(condition.value, { [field]: value });
}

/**
 * 处理第一个时间值变化
 * @param value 时间值
 */
function handleTimeValueChange(value: string) {
  const currentParams = condition.value.param
    ? condition.value.param.split(',')
    : [];
  currentParams[0] = value || '';

  // 如果是范围条件，保留第二个值；否则只保留第一个值
  condition.value.param = needsSecondTimeInput.value
    ? currentParams.slice(0, 2).join(',')
    : currentParams[0];
}

/**
 * 处理第二个时间值变化
 * @param value 时间值
 */
function handleTimeValue2Change(value: string) {
  const currentParams = condition.value.param
    ? condition.value.param.split(',')
    : [''];
  currentParams[1] = value || '';
  condition.value.param = currentParams.slice(0, 2).join(',');
}

/** 监听操作符变化，清理不相关的时间值 */
watch(
  () => condition.value.operator,
  (newOperator) => {
    if (newOperator === IotRuleSceneTriggerTimeOperatorEnum.TODAY.value) {
      // 今日条件不需要时间参数
      condition.value.param = '';
    } else if (!needsSecondTimeInput.value) {
      // 非范围条件只保留第一个时间值
      const currentParams = condition.value.param
        ? condition.value.param.split(',')
        : [];
      condition.value.param = currentParams[0] || '';
    }
  },
);
</script>

<template>
  <div class="flex flex-col gap-4">
    <ElRow :gutter="16">
      <!-- 时间操作符选择 -->
      <ElCol :span="8">
        <ElFormItem label="时间条件" required>
          <ElSelect
            :model-value="condition.operator"
            @update:model-value="
              (value: any) => updateConditionField('operator', value)
            "
            placeholder="请选择时间条件"
            class="w-full"
          >
            <ElOption
              v-for="option in timeOperatorOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            >
              <div class="flex w-full items-center justify-between">
                <div class="flex items-center gap-2">
                  <IconifyIcon :icon="option.icon" :class="option.iconClass" />
                  <span>{{ option.label }}</span>
                </div>
                <ElTag :type="option.tag as any" size="small">
                  {{ option.category }}
                </ElTag>
              </div>
            </ElOption>
          </ElSelect>
        </ElFormItem>
      </ElCol>

      <!-- 时间值输入 -->
      <ElCol :span="8">
        <ElFormItem label="时间值" required>
          <ElTimePicker
            v-if="needsTimeInput"
            :model-value="timeValue"
            @update:model-value="handleTimeValueChange"
            placeholder="请选择时间"
            format="HH:mm:ss"
            value-format="HH:mm:ss"
            class="w-full"
          />
          <ElDatePicker
            v-else-if="needsDateInput"
            :model-value="timeValue"
            @update:model-value="handleTimeValueChange"
            type="datetime"
            placeholder="请选择日期时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="w-full"
          />
          <div v-else class="text-sm text-[var(--el-text-color-secondary)]">
            无需设置时间值
          </div>
        </ElFormItem>
      </ElCol>

      <!-- 第二个时间值（范围条件） -->
      <ElCol :span="8" v-if="needsSecondTimeInput">
        <ElFormItem label="结束时间" required>
          <ElTimePicker
            v-if="needsTimeInput"
            :model-value="timeValue2"
            @update:model-value="handleTimeValue2Change"
            placeholder="请选择结束时间"
            format="HH:mm:ss"
            value-format="HH:mm:ss"
            class="w-full"
          />
          <ElDatePicker
            v-else
            :model-value="timeValue2"
            @update:model-value="handleTimeValue2Change"
            type="datetime"
            placeholder="请选择结束日期时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="w-full"
          />
        </ElFormItem>
      </ElCol>
    </ElRow>
  </div>
</template>
