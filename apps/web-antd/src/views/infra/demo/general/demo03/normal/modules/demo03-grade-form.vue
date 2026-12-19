<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { Demo03Grade } from '#/api/infra/demo/demo03/normal';

import { ref } from 'vue';

import { Form, Input } from 'ant-design-vue';

import { getDemo03GradeByStudentId } from '#/api/infra/demo/demo03/normal';

const formRef = ref<FormInstance>();
const formData = ref<Partial<Demo03Grade>>({
  id: undefined,
  name: undefined,
  teacher: undefined,
});
const rules: Record<string, Rule[]> = {
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  teacher: [{ required: true, message: '班主任不能为空', trigger: 'blur' }],
};
/** 加载学生班级，不存在时保留可编辑的空表单 */
async function load(studentId: number) {
  const data = await getDemo03GradeByStudentId(studentId);
  if (data) {
    formData.value = data;
  }
}

/** 校验学生班级，字段校验失败时返回 false */
async function validate(): Promise<boolean> {
  try {
    await formRef.value!.validate();
    return true;
  } catch (error) {
    if (!(error as { errorFields?: unknown[] })?.errorFields) {
      throw error;
    }
    return false;
  }
}

defineExpose({
  validate,
  getValues: () => formData.value,
  load,
});
</script>

<template>
  <Form
    ref="formRef"
    class="mx-4"
    :model="formData"
    :rules="rules"
    :label-col="{ span: 5 }"
    :wrapper-col="{ span: 18 }"
  >
    <Form.Item label="名字" name="name">
      <Input v-model:value="formData.name" placeholder="请输入名字" />
    </Form.Item>
    <Form.Item label="班主任" name="teacher">
      <Input v-model:value="formData.teacher" placeholder="请输入班主任" />
    </Form.Item>
  </Form>
</template>
