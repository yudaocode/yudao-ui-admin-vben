<script lang="ts" setup>
import type { FormInstance } from 'antdv-next';

import type {
  Demo03StudentNormalRespVO,
  Demo03StudentNormalSaveReqVO,
} from '#/api/infra/demo/demo03/normal';

import { computed, nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import {
  Form,
  FormItem,
  Input,
  message,
  Radio,
  RadioGroup,
  Tabs,
} from 'antdv-next';

import { DatePicker } from '#/adapter/component/date-picker';
import {
  createDemo03Student,
  getDemo03Student,
  updateDemo03Student,
} from '#/api/infra/demo/demo03/normal';
import { Tinymce as RichTextarea } from '#/components/tinymce';
import { $t } from '#/locales';

import Demo03CourseForm from './demo03-course-form.vue';
import Demo03GradeForm from './demo03-grade-form.vue';

type Rule = any;
const emit = defineEmits(['success']);

const formRef = ref<FormInstance>();
const formData = ref<Partial<Demo03StudentNormalSaveReqVO>>({
  id: undefined,
  name: undefined,
  sex: undefined,
  birthday: undefined,
  description: undefined,
});
const rules: Record<string, Rule[]> = {
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  sex: [{ required: true, message: '性别不能为空', trigger: 'blur' }],
  birthday: [{ required: true, message: '出生日期不能为空', trigger: 'blur' }],
  description: [{ required: true, message: '简介不能为空', trigger: 'blur' }],
};
const getTitle = computed(() => {
  return formData.value?.id
    ? $t('ui.actionTitle.edit', ['学生'])
    : $t('ui.actionTitle.create', ['学生']);
});

/** 子表的表单 */
const subTabsName = ref('demo03Course');
const demo03CourseFormRef = ref<InstanceType<typeof Demo03CourseForm>>();
const demo03GradeFormRef = ref<InstanceType<typeof Demo03GradeForm>>();

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    name: undefined,
    sex: undefined,
    birthday: undefined,
    description: undefined,
  };
  formRef.value?.resetFields();
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (
      !formRef.value ||
      !demo03CourseFormRef.value ||
      !demo03GradeFormRef.value
    ) {
      return;
    }
    // 校验表单
    try {
      await formRef.value.validate();
    } catch (error) {
      if (!(error as { errorFields?: unknown[] })?.errorFields) {
        throw error;
      }
      return;
    }
    if (!demo03CourseFormRef.value.validate()) {
      subTabsName.value = 'demo03Course';
      return;
    }
    if (!(await demo03GradeFormRef.value.validate())) {
      subTabsName.value = 'demo03Grade';
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = formData.value as Demo03StudentNormalSaveReqVO;
      data.demo03Courses = demo03CourseFormRef.value.getData();
      data.demo03Grade = demo03GradeFormRef.value.getValues();
      await (formData.value?.id
        ? updateDemo03Student(data)
        : createDemo03Student(data));
      // 关闭并提示
      await modalApi.close();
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
    // 加载数据：主表与子表在同一次锁定内加载完成，才允许保存
    const data = modalApi.getData() as Demo03StudentNormalRespVO | null;
    if (!data?.id) {
      return;
    }
    formData.value = { id: data.id };
    modalApi.lock();
    try {
      await nextTick();
      const [student] = await Promise.all([
        getDemo03Student(data.id),
        demo03CourseFormRef.value!.load(data.id),
        demo03GradeFormRef.value!.load(data.id),
      ]);
      formData.value = student;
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
  <Modal :title="getTitle">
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
      <FormItem label="出生日期" name="birthday">
        <DatePicker
          v-model:value="formData.birthday"
          value-format="x"
          placeholder="选择出生日期"
        />
      </FormItem>
      <FormItem label="简介" name="description">
        <RichTextarea v-model="formData.description" height="500px" />
      </FormItem>
    </Form>
    <!-- 子表的表单 -->
    <Tabs v-model:active-key="subTabsName">
      <TabPane key="demo03Course" tab="学生课程" :force-render.camel="true">
        <Demo03CourseForm ref="demo03CourseFormRef" />
      </TabPane>
      <TabPane key="demo03Grade" tab="学生班级" :force-render.camel="true">
        <Demo03GradeForm ref="demo03GradeFormRef" />
      </TabPane>
    </Tabs>
  </Modal>
</template>
