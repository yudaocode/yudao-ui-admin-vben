<!-- 示例联系人新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus';

import type { Demo01ContactSaveReqVO } from '#/api/infra/demo/demo01';

import { computed, reactive, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import {
  ElDatePicker,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElRadio,
  ElRadioGroup,
} from 'element-plus';

import {
  createDemo01Contact,
  getDemo01Contact,
  updateDemo01Contact,
} from '#/api/infra/demo/demo01';
import { Tinymce as RichTextarea } from '#/components/tinymce';
import { ImageUpload } from '#/components/upload';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}示例联系人`,
);
const formRef = ref<FormInstance>();
const formData = ref<Partial<Demo01ContactSaveReqVO>>({
  id: undefined,
  name: undefined,
  sex: undefined,
  birthday: undefined,
  description: undefined,
  avatar: undefined,
});
const rules = reactive<FormRules>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  sex: [{ required: true, message: '性别不能为空', trigger: 'blur' }],
  birthday: [{ required: true, message: '出生年不能为空', trigger: 'blur' }],
  description: [{ required: true, message: '简介不能为空', trigger: 'blur' }],
});

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    name: undefined,
    sex: undefined,
    birthday: undefined,
    description: undefined,
    avatar: undefined,
  };
  formRef.value?.resetFields();
}

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const valid = await formRef.value?.validate(() => undefined);
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = formData.value as Demo01ContactSaveReqVO;
      await (formData.value?.id
        ? updateDemo01Contact(data)
        : createDemo01Contact(data));
      await modalApi.close();
      // 发送操作成功的事件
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
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    formData.value = { id: data.id };
    modalApi.lock();
    try {
      formData.value = await getDemo01Contact(data.id);
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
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
      <ElFormItem label="名字" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入名字" />
      </ElFormItem>
      <ElFormItem label="性别" prop="sex">
        <ElRadioGroup v-model="formData.sex">
          <ElRadio
            v-for="(dict, index) in getIntDictOptions(
              DICT_TYPE.SYSTEM_USER_SEX,
            )"
            :key="index"
            :label="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="出生年" prop="birthday">
        <ElDatePicker
          v-model="formData.birthday"
          value-format="x"
          placeholder="选择出生年"
        />
      </ElFormItem>
      <ElFormItem label="简介" prop="description">
        <RichTextarea v-model="formData.description" height="500px" />
      </ElFormItem>
      <ElFormItem label="头像" prop="avatar">
        <ImageUpload v-model="formData.avatar" />
      </ElFormItem>
    </ElForm>
  </Modal>
</template>
