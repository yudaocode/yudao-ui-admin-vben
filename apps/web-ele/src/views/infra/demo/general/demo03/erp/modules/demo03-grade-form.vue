<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus';

import type { Demo03Grade } from '#/api/infra/demo/demo03/erp';

import { computed, reactive, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElForm, ElFormItem, ElInput, ElMessage } from 'element-plus';

import {
  createDemo03Grade,
  getDemo03Grade,
  updateDemo03Grade,
} from '#/api/infra/demo/demo03/erp';
import { $t } from '#/locales';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}学生班级`);

const formRef = ref<FormInstance>();
const formData = ref<Partial<Demo03Grade>>({
  id: undefined,
  studentId: undefined,
  name: undefined,
  teacher: undefined,
});
const rules = reactive<FormRules>({
  studentId: [{ required: true, message: '学生编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  teacher: [{ required: true, message: '班主任不能为空', trigger: 'blur' }],
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const valid = await formRef.value?.validate(() => undefined);
    if (!valid) {
      return;
    }

    modalApi.lock();
    try {
      // 提交表单
      const data = formData.value as Demo03Grade;
      await (formData.value?.id
        ? updateDemo03Grade(data)
        : createDemo03Grade(data));
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetForm();
      return;
    }

    let data = modalApi.getData() as Demo03Grade;
    if (!data) {
      return;
    }
    if (data.id) {
      modalApi.lock();
      try {
        data = await getDemo03Grade(data.id);
      } finally {
        modalApi.unlock();
      }
    }
    // 设置到 values
    formData.value = data;
  },
});

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    studentId: undefined,
    name: undefined,
    teacher: undefined,
  };
  formRef.value?.resetFields();
}
</script>

<template>
  <Modal :title="title">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="120px"
      label-position="right"
    >
      <ElFormItem label="学生编号" prop="studentId">
        <ElInput v-model="formData.studentId" placeholder="请输入学生编号" />
      </ElFormItem>
      <ElFormItem label="名字" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入名字" />
      </ElFormItem>
      <ElFormItem label="班主任" prop="teacher">
        <ElInput v-model="formData.teacher" placeholder="请输入班主任" />
      </ElFormItem>
    </ElForm>
  </Modal>
</template>
