<!-- 示例联系人新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'antdv-next';

import type { Demo01ContactSaveReqVO } from '#/api/infra/demo/demo01';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { Form, FormItem, Input, message, Radio, RadioGroup } from 'antdv-next';

import { DatePicker } from '#/adapter/component/date-picker';
import {
  createDemo01Contact,
  getDemo01Contact,
  updateDemo01Contact,
} from '#/api/infra/demo/demo01';
import { Tinymce as RichTextarea } from '#/components/tinymce';
import { ImageUpload } from '#/components/upload';
import { $t } from '#/locales';

type Rule = any;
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
const rules: Record<string, Rule[]> = {
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  sex: [{ required: true, message: '性别不能为空', trigger: 'blur' }],
  birthday: [{ required: true, message: '出生年不能为空', trigger: 'blur' }],
  description: [{ required: true, message: '简介不能为空', trigger: 'blur' }],
};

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
    await formRef.value!.validate();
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
      message.success($t('ui.actionMessage.operationSuccess'));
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
    <Form
      ref="formRef"
      :model="formData"
      :rules="rules"
      :label-col="{ span: 5 }"
      :wrapper-col="{ span: 18 }"
    >
      <FormItem label="名字" name="name">
        <Input v-model:value="formData.name" placeholder="请输入名字" />
      </FormItem>
      <FormItem label="性别" name="sex">
        <RadioGroup v-model:value="formData.sex">
          <Radio
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
            :key="dict.value.toString()"
            :value="dict.value"
          >
            {{ dict.label }}
          </Radio>
        </RadioGroup>
      </FormItem>
      <FormItem label="出生年" name="birthday">
        <DatePicker
          v-model:value="formData.birthday"
          value-format="x"
          placeholder="选择出生年"
        />
      </FormItem>
      <FormItem label="简介" name="description">
        <RichTextarea v-model="formData.description" height="500px" />
      </FormItem>
      <FormItem label="头像" name="avatar">
        <ImageUpload v-model:value="formData.avatar" />
      </FormItem>
    </Form>
  </Modal>
</template>
