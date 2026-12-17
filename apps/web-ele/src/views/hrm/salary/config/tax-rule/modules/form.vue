<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';
import { HrmSalaryTaxCycleType, HrmSalaryTaxType } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSalaryTaxRule,
  getSalaryTaxRule,
  updateSalaryTaxRule,
} from '#/api/hrm/salary/config/tax-rule';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

defineOptions({ name: 'HrmSalaryTaxRuleForm' });

const emit = defineEmits(['success']);

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 96 },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  handleValuesChange(values, fieldsChanged) {
    if (!fieldsChanged.includes('type')) return;
    if (values.type === HrmSalaryTaxType.SALARY) {
      formApi.setValues({
        cycleType: HrmSalaryTaxCycleType.JANUARY_TO_DECEMBER,
        decimalScale: 2,
        taxEnabled: true,
        threshold: 5000,
      });
    } else if (values.type === HrmSalaryTaxType.REMUNERATION) {
      formApi.setValues({
        cycleType: undefined,
        decimalScale: 2,
        taxEnabled: true,
        threshold: 800,
      });
    } else {
      formApi.setValues({
        cycleType: undefined,
        decimalScale: undefined,
        taxEnabled: false,
        threshold: 0,
      });
    }
  },
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      await (values.id
        ? updateSalaryTaxRule(values as any)
        : createSalaryTaxRule(values as any));
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen) {
    if (!isOpen) return;
    const { id } = modalApi.getData() as { id?: number };
    modalApi.setState({
      title: $t(
        id ? 'ui.actionTitle.edit' : 'ui.actionTitle.create',
        ['计税规则'],
      ),
    });
    await formApi.reset();
    try {
      await formApi.setValues(
        id
          ? await getSalaryTaxRule(id)
          : {
              cycleType: HrmSalaryTaxCycleType.JANUARY_TO_DECEMBER,
              decimalScale: 2,
              name: '',
              taxEnabled: true,
              threshold: 5000,
              type: HrmSalaryTaxType.SALARY,
            },
      );
    } catch (error) {
      await modalApi.close();
      throw error;
    }
  },
});
</script>

<template>
  <Modal class="w-[620px]">
    <Form class="mx-4" />
  </Modal>
</template>
