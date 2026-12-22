<script lang="ts" setup>
import type { HrmPerformanceResultTemplateRespVO } from '#/api/hrm/performance/config/result-template';
import type { HrmPerformancePlanSaveReqVO } from '#/api/hrm/performance/plan';

import { computed, ref } from 'vue';

import { DatePicker, Form, Select, Switch } from 'ant-design-vue';

import { LevelForm } from '#/views/hrm/performance/config/result-template/components';

defineOptions({ name: 'HrmPerformancePlanResultForm' });

const props = defineProps<{
  disabled: boolean;
  resultTemplateList: HrmPerformanceResultTemplateRespVO[];
}>();

const model = defineModel<HrmPerformancePlanSaveReqVO>({
  required: true,
});
const resultLevelFormRef = ref<InstanceType<typeof LevelForm>>();

const resultTemplateOptions = computed(() =>
  props.resultTemplateList.filter((t) => t.id !== undefined),
);

const resultLevels = computed({
  get: () => model.value.resultConfig?.levels || [],
  set: (value) => {
    model.value.resultConfig = {
      name: model.value.resultConfig?.name || '',
      levels: value,
    };
  },
});

const syncToSalary = computed({
  get: () => Boolean(model.value.syncToSalary),
  set: (value) => {
    model.value.syncToSalary = value;
    if (!value) {
      model.value.paidForMonth = '';
    }
  },
});

/** 切换考核结果模板 */
function handleResultTemplateChange() {
  const resultTemplateId = model.value.resultTemplateId;
  const resultTemplate = props.resultTemplateList.find(
    (t) => t.id === resultTemplateId,
  );
  model.value.resultConfig = resultTemplate
    ? {
        name: resultTemplate.name,
        levels: resultTemplate.levels.map((level) => ({ ...level })),
      }
    : { name: '', levels: [] };
}

/** 校验结果等级 */
function validate() {
  return resultLevelFormRef.value?.validate();
}

defineExpose({ validate });
</script>

<template>
  <div class="mx-auto max-w-[1100px]">
    <Form.Item label="考核结果模板" required>
      <Select
        v-model:value="model.resultTemplateId"
        :options="
          resultTemplateOptions.map((t) => ({ label: t.name, value: t.id! }))
        "
        allow-clear
        placeholder="请选择考核结果模板"
        show-search
        @change="handleResultTemplateChange"
      />
    </Form.Item>
    <Form.Item label="同步到薪资">
      <Switch v-model:checked="syncToSalary" />
    </Form.Item>
    <Form.Item v-if="model.syncToSalary" label="参与计薪月份" required>
      <DatePicker
        v-model:value="model.paidForMonth"
        class="w-full"
        picker="month"
        placeholder="请选择参与计薪月份"
        value-format="YYYY-MM"
      />
    </Form.Item>
    <Form.Item label="结果等级" required>
      <LevelForm
        ref="resultLevelFormRef"
        v-model="resultLevels"
        :disabled="props.disabled"
      />
    </Form.Item>
  </div>
</template>
