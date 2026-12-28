<script lang="ts" setup>
import type {
  HrmPerformanceAssessmentTemplateDimension,
  HrmPerformanceAssessmentTemplateQuota,
} from '#/api/hrm/performance/config/assessment-template';

import { ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { useDimensionFormSchema } from '../data';

defineOptions({ name: 'HrmPerformanceAssessmentDimensionForm' });

const emit = defineEmits<{
  confirm: [value: HrmPerformanceAssessmentTemplateDimension];
}>();

const quotas = ref<HrmPerformanceAssessmentTemplateQuota[]>([]);

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 112 },
  layout: 'horizontal',
  schema: useDimensionFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    const values = await formApi.getValues();
    emit('confirm', {
      ...values,
      name: values.name?.trim(),
      remark: values.remark?.trim(),
      quotas: quotas.value,
    } as HrmPerformanceAssessmentTemplateDimension);
    await modalApi.close();
  },
  async onOpenChange(isOpen) {
    if (!isOpen) {
      return;
    }
    const dimension = modalApi.getData() as
      | HrmPerformanceAssessmentTemplateDimension
      | undefined;
    quotas.value = [...(dimension?.quotas || [])];
    await formApi.resetForm();
    if (dimension) {
      await formApi.setValues(dimension);
    }
  },
});
</script>

<template>
  <Modal class="w-[560px]" title="考核维度">
    <Form class="mx-4" />
  </Modal>
</template>
