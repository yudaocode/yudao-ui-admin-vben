<!-- 候选人新增和编辑表单 -->
<script lang="ts" setup>
import type { HrmRecruitCandidateRespVO } from '#/api/hrm/recruit/candidate';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import {
  createRecruitCandidate,
  getRecruitCandidate,
  updateRecruitCandidate,
} from '#/api/hrm/recruit/candidate';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新建'}候选人`);
const formData = ref<HrmRecruitCandidateRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 110,
  },
  wrapperClass: 'grid-cols-2',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = (await formApi.getValues()) as HrmRecruitCandidateRespVO;
      data.resumeUrls ??= [];
      await (formData.value?.id
        ? updateRecruitCandidate(data)
        : createRecruitCandidate(data));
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
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as HrmRecruitCandidateRespVO;
    if (!data?.id) {
      await formApi.setValues({ resumeUrls: [], sex: 1 });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getRecruitCandidate(data.id);
      formData.value.resumeUrls ??= [];
      await formApi.setValues(formData.value);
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
  <Modal :title="title" class="w-[920px]">
    <Form class="mx-4" />
  </Modal>
</template>
