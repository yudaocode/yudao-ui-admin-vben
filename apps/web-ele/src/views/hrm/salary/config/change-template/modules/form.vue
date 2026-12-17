<script lang="ts" setup>
import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSalaryChangeTemplate,
  getSalaryChangeTemplate,
  updateSalaryChangeTemplate,
} from '#/api/hrm/salary/config/change-template';
import { getSalaryOptionSimpleList } from '#/api/hrm/salary/config/option';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

defineOptions({ name: 'HrmSalaryChangeTemplateForm' });

const emit = defineEmits(['success']);

const [Form, formApi] = useVbenForm({
  commonConfig: { componentProps: { class: 'w-full' }, labelWidth: 96 },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      await (values.id
        ? updateSalaryChangeTemplate(values as any)
        : createSalaryChangeTemplate(values as any));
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
        ['调薪模板'],
      ),
    });
    await formApi.reset();
    try {
      await formApi.setValues(
        id
          ? await getSalaryChangeTemplate(id)
          : {
              defaultStatus: false,
              name: '',
              options: await getSalaryOptionSimpleList(true),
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
  <Modal class="w-[720px]">
    <Form class="mx-4" />
  </Modal>
</template>
