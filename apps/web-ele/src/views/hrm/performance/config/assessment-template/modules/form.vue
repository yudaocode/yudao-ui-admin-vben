<!-- 考核指标模板新增和编辑表单 -->
<script lang="ts" setup>
import type { HrmPerformanceAssessmentTemplateSaveReqVO } from '#/api/hrm/performance/config/assessment-template';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';
import {
  HrmPerformanceScoreCalculation,
  HrmPerformanceUpperLimitType,
} from '@vben/constants';

import { ElMessage } from 'element-plus';

import {
  createPerformanceAssessmentTemplate,
  getPerformanceAssessmentTemplate,
  updatePerformanceAssessmentTemplate,
} from '#/api/hrm/performance/config/assessment-template';
import { $t } from '#/locales';

import { ConfigEditor } from '../components';
import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();

const title = computed(
  () => `${configData.value.id ? '编辑' : '新增'}考核指标模板`,
);
const configData =
  ref<HrmPerformanceAssessmentTemplateSaveReqVO>(createDefault());
const configEditorRef = ref<InstanceType<typeof ConfigEditor>>();

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 112 },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    if (!configEditorRef.value?.validate()) {
      return;
    }
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      const data: HrmPerformanceAssessmentTemplateSaveReqVO = {
        ...configData.value,
        ...values,
      };
      await (data.id
        ? updatePerformanceAssessmentTemplate(data)
        : createPerformanceAssessmentTemplate(data));
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const payload = modalApi.getData() as { id?: number };
    if (payload?.id) {
      configData.value = { ...createDefault(), id: payload.id };
      modalApi.lock();
      try {
        configData.value = await getPerformanceAssessmentTemplate(payload.id);
        await formApi.setValues(configData.value);
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
    } else {
      configData.value = createDefault();
      await formApi.setValues(configData.value);
    }
  },
});

/** 创建考核模板默认表单数据 */
function createDefault(): HrmPerformanceAssessmentTemplateSaveReqVO {
  return {
    name: '',
    illustrate: '',
    scoreCalculation: HrmPerformanceScoreCalculation.WEIGHTED,
    upperLimitType: HrmPerformanceUpperLimitType.UNIFIED,
    upperLimitScore: 100,
    dimensions: [],
  };
}
</script>

<template>
  <Modal :title="title" class="w-[1120px]">
    <Form class="mx-4" />
    <ConfigEditor ref="configEditorRef" v-model="configData" class="mx-4" />
  </Modal>
</template>
