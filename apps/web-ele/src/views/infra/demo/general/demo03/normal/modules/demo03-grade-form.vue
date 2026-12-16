<script lang="ts" setup>
import type { FormRules } from 'element-plus';

import type { Demo03Grade } from '#/api/infra/demo/demo03/normal';

import { reactive, ref } from 'vue';

import { ElForm, ElFormItem, ElInput } from 'element-plus';

import { getDemo03GradeByStudentId } from '#/api/infra/demo/demo03/normal';

const formRef = ref();
const formData = ref<Partial<Demo03Grade>>({
  id: undefined,
  name: undefined,
  teacher: undefined,
});
const rules = reactive<FormRules>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  teacher: [{ required: true, message: '班主任不能为空', trigger: 'blur' }],
});
/** 加载学生班级，不存在时保留可编辑的空表单 */
async function load(studentId: number) {
  const data = await getDemo03GradeByStudentId(studentId);
  if (data) {
    formData.value = data;
  }
}

/** 校验学生班级，字段校验失败时返回 false */
async function validate(): Promise<boolean> {
  return await formRef.value!.validate(() => undefined);
}

/** 暴露出表单校验方法、表单值获取方法和加载方法 */
defineExpose({
  validate,
  getValues: () => formData.value,
  load,
});
</script>

<template>
  <ElForm
    ref="formRef"
    class="mx-4"
    :model="formData"
    :rules="rules"
    label-width="120px"
    label-position="right"
  >
    <ElFormItem label="名字" prop="name">
      <ElInput v-model="formData.name" placeholder="请输入名字" />
    </ElFormItem>
    <ElFormItem label="班主任" prop="teacher">
      <ElInput v-model="formData.teacher" placeholder="请输入班主任" />
    </ElFormItem>
  </ElForm>
</template>
