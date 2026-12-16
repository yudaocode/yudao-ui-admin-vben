<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus';

import type {
  Demo03StudentNormalRespVO,
  Demo03StudentNormalSaveReqVO,
} from '#/api/infra/demo/demo03/normal';

import { computed, nextTick, reactive, ref } from 'vue';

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
  ElTabPane,
  ElTabs,
} from 'element-plus';

import {
  createDemo03Student,
  getDemo03Student,
  updateDemo03Student,
} from '#/api/infra/demo/demo03/normal';
import { Tinymce as RichTextarea } from '#/components/tinymce';
import { $t } from '#/locales';

import Demo03CourseForm from './demo03-course-form.vue';
import Demo03GradeForm from './demo03-grade-form.vue';

const emit = defineEmits(['success']);

const formRef = ref<FormInstance>();
const formData = ref<Partial<Demo03StudentNormalSaveReqVO>>({
  id: undefined,
  name: undefined,
  sex: undefined,
  birthday: undefined,
  description: undefined,
});
const rules = reactive<FormRules>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  sex: [{ required: true, message: '性别不能为空', trigger: 'blur' }],
  birthday: [{ required: true, message: '出生日期不能为空', trigger: 'blur' }],
  description: [{ required: true, message: '简介不能为空', trigger: 'blur' }],
});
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
    if (!(await formRef.value.validate(() => undefined))) return;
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
      <ElFormItem label="出生日期" prop="birthday">
        <ElDatePicker
          v-model="formData.birthday"
          value-format="x"
          placeholder="选择出生日期"
        />
      </ElFormItem>
      <ElFormItem label="简介" prop="description">
        <RichTextarea v-model="formData.description" height="500px" />
      </ElFormItem>
    </ElForm>
    <!-- 子表的表单 -->
    <ElTabs v-model="subTabsName">
      <ElTabPane name="demo03Course" label="学生课程">
        <Demo03CourseForm ref="demo03CourseFormRef" />
      </ElTabPane>
      <ElTabPane name="demo03Grade" label="学生班级">
        <Demo03GradeForm ref="demo03GradeFormRef" />
      </ElTabPane>
    </ElTabs>
  </Modal>
</template>
