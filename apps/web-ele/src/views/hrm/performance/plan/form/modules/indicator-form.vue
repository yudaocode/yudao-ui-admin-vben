<script lang="ts" setup>
import type { HrmPerformancePlanSaveReqVO } from '#/api/hrm/performance/plan';

import { computed, ref } from 'vue';

import { ElEmpty, ElFormItem } from 'element-plus';

import { getPerformanceAssessmentTemplate } from '#/api/hrm/performance/config/assessment-template';
import {
  ConfigEditor,
  TemplateSelect,
} from '#/views/hrm/performance/config/assessment-template/components';
import {
  cloneAssessmentConfig,
  createDefaultAssessmentConfig,
} from '#/views/hrm/utils';

defineOptions({ name: 'HrmPerformancePlanIndicatorForm' });

const props = defineProps<{ disabled: boolean }>();
const model = defineModel<HrmPerformancePlanSaveReqVO>({
  required: true,
});
const templateLoading = ref(false);
const configEditorRef = ref<InstanceType<typeof ConfigEditor>>();

const assessmentConfig = computed({
  get: () => model.value.assessmentConfig || createDefaultAssessmentConfig(),
  set: (value) => {
    model.value.assessmentConfig = value;
  },
});

/** 切换考核模板 */
async function handleAssessmentTemplateChange(templateId?: number) {
  model.value.assessmentConfig = createDefaultAssessmentConfig();
  if (!templateId) {
    return;
  }
  templateLoading.value = true;
  try {
    const template = await getPerformanceAssessmentTemplate(templateId);
    if (model.value.assessmentTemplateId !== templateId) {
      return;
    }
    model.value.assessmentConfig = cloneAssessmentConfig(template);
  } finally {
    templateLoading.value = false;
  }
}

/** 校验考核指标 */
function validate() {
  return (
    Boolean(model.value.assessmentTemplateId) &&
    Boolean(configEditorRef.value?.validate())
  );
}

defineExpose({ validate });
</script>

<template>
  <div class="mx-auto max-w-[1200px]">
    <div v-loading="templateLoading">
      <ConfigEditor
        ref="configEditorRef"
        v-model="assessmentConfig"
        :disabled="props.disabled"
        :show-dimensions="Boolean(model.assessmentTemplateId)"
        target-value-readonly
      >
        <template #after-score-config>
          <ElFormItem class="mt-4" label="考核指标模板" required>
            <TemplateSelect
              v-model="model.assessmentTemplateId"
              @update:model-value="handleAssessmentTemplateChange"
            />
          </ElFormItem>
        </template>
      </ConfigEditor>
      <ElEmpty
        v-if="!model.assessmentTemplateId"
        description="请选择考核指标模板"
      />
    </div>
  </div>
</template>
