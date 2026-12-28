<!-- 学生新增和编辑表单 -->
<script lang="ts" setup>
import type {
  Demo03StudentNormalRespVO,
  Demo03StudentNormalSaveReqVO,
} from '#/api/infra/demo/demo03/normal';

import { computed, nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message, TabPane, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  createDemo03Student,
  getDemo03Student,
  updateDemo03Student,
} from '#/api/infra/demo/demo03/normal';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import Demo03CourseForm from './demo03-course-form.vue';
import Demo03GradeForm from './demo03-grade-form.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}学生`);
const formData = ref<Partial<Demo03StudentNormalRespVO>>();
const subTabsName = ref('demo03Course');
const demo03CourseFormRef = ref<InstanceType<typeof Demo03CourseForm>>();
const demo03GradeFormRef = ref<InstanceType<typeof Demo03GradeForm>>();

const [Form, formApi] = useVbenForm<Demo03StudentNormalSaveReqVO>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    if (!demo03CourseFormRef.value || !demo03GradeFormRef.value) {
      return;
    }
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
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
      // 提交请求
      const data: Demo03StudentNormalSaveReqVO = {
        ...(await formApi.getValues()),
        demo03Courses: demo03CourseFormRef.value.getData(),
        demo03Grade: await demo03GradeFormRef.value.getValues(),
      };
      await (formData.value?.id
        ? updateDemo03Student(data)
        : createDemo03Student(data));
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
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData();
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
      await formApi.setValues(student);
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
    <Form class="mx-4" />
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
