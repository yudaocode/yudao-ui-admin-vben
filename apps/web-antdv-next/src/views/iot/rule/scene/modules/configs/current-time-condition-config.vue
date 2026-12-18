<script setup lang="ts">
import type { IotSceneRuleTriggerCondition } from '#/api/iot/rule/scene';

import { computed, watch } from 'vue';

import { IotRuleSceneTriggerTimeOperatorEnum } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { dayjsToString } from '@vben/utils';

import { useVModel } from '@vueuse/core';
import {
  Col,
  DatePicker,
  FormItem,
  Row,
  Select,
  Tag,
  TimePicker,
} from 'antdv-next';
import dayjs from 'dayjs';

/** 当前时间条件配置组件 */
defineOptions({ name: 'CurrentTimeConditionConfig' });

const props = defineProps<{
  modelValue: IotSceneRuleTriggerCondition;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: IotSceneRuleTriggerCondition];
}>();

const condition = useVModel(props, 'modelValue', emit);

const timeOperatorOptions = [
  {
    value: IotRuleSceneTriggerTimeOperatorEnum.BEFORE_TIME.value,
    label: IotRuleSceneTriggerTimeOperatorEnum.BEFORE_TIME.name,
    icon: 'ep:arrow-left',
    iconClass: 'text-blue-500',
    tag: 'processing',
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
    tag: 'default',
    category: '时间点',
  },
  {
    value: IotRuleSceneTriggerTimeOperatorEnum.TODAY.value,
    label: IotRuleSceneTriggerTimeOperatorEnum.TODAY.name,
    icon: 'ep:calendar',
    iconClass: 'text-red-500',
    tag: 'error',
    category: '日期',
  },
];

const needsTimeInput = computed(() => {
  const timeOnlyOperators = [
    IotRuleSceneTriggerTimeOperatorEnum.BEFORE_TIME.value,
    IotRuleSceneTriggerTimeOperatorEnum.AFTER_TIME.value,
    IotRuleSceneTriggerTimeOperatorEnum.BETWEEN_TIME.value,
    IotRuleSceneTriggerTimeOperatorEnum.AT_TIME.value,
  ];
  return timeOnlyOperators.includes(condition.value.operator as any);
});

const needsDateInput = computed(() => false); // 当前只支持时间维度的判断

const needsSecondTimeInput = computed(() => {
  return (
    condition.value.operator ===
    IotRuleSceneTriggerTimeOperatorEnum.BETWEEN_TIME.value
  );
});

const timeValue = computed(() => {
  if (!condition.value.param) {
    return '';
  }
  const params = condition.value.param.split(',');
  return params[0] || '';
}); // 从 param 中解析时间值

const timeValue2 = computed(() => {
  if (!condition.value.param) {
    return '';
  }
  const params = condition.value.param.split(',');
  return params[1] || '';
}); // 从 param 中解析第二个时间值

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
 * @param value 时间值；已配置 value-format，运行时为字符串，清空时为 null
 */
function handleTimeValueChange(value: unknown) {
  if (Array.isArray(value)) {
    return;
  }
  const normalized =
    typeof value === 'string' || dayjs.isDayjs(value)
      ? dayjsToString(value)
      : '';
  const currentParams = condition.value.param
    ? condition.value.param.split(',')
    : [];
  currentParams[0] = normalized;

  // 如果是范围条件，保留第二个值；否则只保留第一个值
  condition.value.param = needsSecondTimeInput.value
    ? currentParams.slice(0, 2).join(',')
    : currentParams[0];
}

/**
 * 处理第二个时间值变化
 * @param value 时间值；已配置 value-format，运行时为字符串，清空时为 null
 */
function handleTimeValue2Change(value: unknown) {
  if (Array.isArray(value)) {
    return;
  }
  const normalized =
    typeof value === 'string' || dayjs.isDayjs(value)
      ? dayjsToString(value)
      : '';
  const currentParams = condition.value.param
    ? condition.value.param.split(',')
    : [''];
  currentParams[1] = normalized;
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
    <Row :gutter="16">
      <!-- 时间操作符选择 -->
      <Col :span="8">
        <FormItem label="时间条件" required>
          <Select
            :value="condition.operator"
            @update:value="
              (value: any) => updateConditionField('operator', value)
            "
            placeholder="请选择时间条件"
            class="w-full"
            :options="timeOperatorOptions"
          >
            <template #optionRender="{ option }">
              <div class="flex w-full items-center justify-between">
                <div class="flex items-center gap-2">
                  <IconifyIcon
                    :icon="option.data.icon"
                    :class="option.data.iconClass"
                  />
                  <span>{{ option.data.label }}</span>
                </div>
                <Tag :color="option.data.tag">
                  {{ option.data.category }}
                </Tag>
              </div>
            </template>
          </Select>
        </FormItem>
      </Col>

      <!-- 时间值输入 -->
      <Col :span="8">
        <FormItem label="时间值" required>
          <TimePicker
            v-if="needsTimeInput"
            :value="timeValue"
            @update:value="handleTimeValueChange"
            placeholder="请选择时间"
            format="HH:mm:ss"
            value-format="HH:mm:ss"
            class="w-full"
          />
          <DatePicker
            v-else-if="needsDateInput"
            :value="timeValue"
            @update:value="handleTimeValueChange"
            type="datetime"
            placeholder="请选择日期时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="w-full"
          />
          <div v-else class="text-sm text-muted-foreground">无需设置时间值</div>
        </FormItem>
      </Col>

      <!-- 第二个时间值（范围条件） -->
      <Col :span="8" v-if="needsSecondTimeInput">
        <FormItem label="结束时间" required>
          <TimePicker
            v-if="needsTimeInput"
            :value="timeValue2"
            @update:value="handleTimeValue2Change"
            placeholder="请选择结束时间"
            format="HH:mm:ss"
            value-format="HH:mm:ss"
            class="w-full"
          />
          <DatePicker
            v-else
            :value="timeValue2"
            @update:value="handleTimeValue2Change"
            type="datetime"
            placeholder="请选择结束日期时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
            class="w-full"
          />
        </FormItem>
      </Col>
    </Row>
  </div>
</template>
