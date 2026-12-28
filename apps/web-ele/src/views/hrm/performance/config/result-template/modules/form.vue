<!-- 考核结果设置新增和编辑表单 -->
<script lang="ts" setup>
import type {
  HrmPerformanceResultTemplateLevel,
  HrmPerformanceResultTemplateSaveReqVO,
} from '#/api/hrm/performance/config/result-template';

import { ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { ElFormItem, ElMessage } from 'element-plus';

import {
  createPerformanceResultTemplate,
  getPerformanceResultTemplate,
  updatePerformanceResultTemplate,
} from '#/api/hrm/performance/config/result-template';
import { $t } from '#/locales';

import { LevelForm } from '../components';
import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();

const levels = ref<HrmPerformanceResultTemplateLevel[]>([]);
const levelFormRef = ref<InstanceType<typeof LevelForm>>();

const [FormComp, formApi] = useVbenForm({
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
    if (!levelFormRef.value?.validate()) {
      return;
    }
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      const data: HrmPerformanceResultTemplateSaveReqVO = {
        ...values,
        name: values.name as string,
        levels: levels.value,
      };
      await (data.id
        ? updatePerformanceResultTemplate(data)
        : createPerformanceResultTemplate(data));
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
    modalApi.setState({
      title: `${payload?.id ? '编辑' : '新增'}考核结果设置`,
    });
    if (payload?.id) {
      modalApi.lock();
      try {
        const detail = await getPerformanceResultTemplate(payload.id);
        levels.value = detail.levels || [];
        await formApi.setValues(detail);
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
    } else {
      levels.value = [
        { name: 'S', minScore: 85, maxScore: 100, coefficient: 1.2 },
        { name: 'A', minScore: 75, maxScore: 84.99, coefficient: 1 },
        { name: 'B', minScore: 60, maxScore: 74.99, coefficient: 0.8 },
        { name: 'C', minScore: 0, maxScore: 59.99, coefficient: 0.6 },
      ];
      await formApi.setValues({ name: '' });
    }
  },
});
</script>

<template>
  <Modal class="w-[920px]">
    <FormComp class="mx-4" />
    <ElFormItem class="mx-4" label="结果等级" required>
      <LevelForm ref="levelFormRef" v-model="levels" />
    </ElFormItem>
  </Modal>
</template>
