<!-- 签到规则新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MemberSignInConfigRespVO,
  MemberSignInConfigSaveReqVO,
} from '#/api/member/signin/config';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createSignInConfig,
  getSignInConfig,
  updateSignInConfig,
} from '#/api/member/signin/config';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}签到规则`);
const formData = ref<MemberSignInConfigRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 90,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MemberSignInConfigSaveReqVO;
      if (!((data.point ?? 0) > 0 || (data.experience ?? 0) > 0)) {
        ElMessage.error('奖励积分与奖励经验至少配置一个');
        return;
      }
      // 提交请求
      await (formData.value?.id
        ? updateSignInConfig(data)
        : createSignInConfig(data));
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
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getSignInConfig(data.id);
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
  <Modal class="w-2/5" :title="title">
    <Form class="mx-4" />
  </Modal>
</template>
