<!-- 邮箱账号新增和编辑表单 -->
<script lang="ts" setup>
import type {
  OaMailAccountRespVO,
  OaMailAccountSaveReqVO,
} from '#/api/oa/mail/account';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElInput, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createMailAccount,
  getMailAccount,
  updateMailAccount,
} from '#/api/oa/mail/account';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}邮箱账号`);
const formData = ref<OaMailAccountRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

/** 邮箱失焦后补充默认登录名 */
async function handleMailBlur() {
  const { mail, username } = await formApi.getValues();
  if (!username) {
    formApi.setFieldValue('username', mail);
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交表单
      const data = (await formApi.getValues()) as OaMailAccountSaveReqVO;
      await (formData.value?.id
        ? updateMailAccount(data)
        : createMailAccount(data));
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
    const data = modalApi.getData() as OaMailAccountRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      // 修改时，设置数据
      formData.value = await getMailAccount(data.id);
      // 设置到 values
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
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4">
      <!-- 邮箱地址：失焦后补充默认登录名 -->
      <template #mail="slotProps">
        <ElInput v-bind="slotProps.componentProps" @blur="handleMailBlur" />
      </template>
    </Form>
  </Modal>
</template>
