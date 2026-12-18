<script lang="ts" setup>
import type { Demo03Grade } from '#/api/infra/demo/demo03/normal';

import { useVbenForm } from '#/adapter/form';
import { getDemo03GradeByStudentId } from '#/api/infra/demo/demo03/normal';

import { useDemo03GradeFormSchema } from '../data';

const [Form, formApi] = useVbenForm<Demo03Grade>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
  },
  layout: 'horizontal',
  schema: useDemo03GradeFormSchema(),
  showDefaultActions: false,
});

/** 加载学生班级 */
async function load(studentId: number) {
  const data = await getDemo03GradeByStudentId(studentId);
  if (data) {
    await formApi.setValues(data);
  }
}

/** 校验学生班级 */
async function validate() {
  const { valid } = await formApi.validate();
  return valid;
}

defineExpose({ getValues: formApi.getValues, load, validate });
</script>

<template>
  <Form class="mx-4" />
</template>
