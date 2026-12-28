<script lang="ts" setup>
import type { MemberUserRespVO } from '#/api/member/user';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { getUser, updateUserPoint } from '#/api/member/user';
import { $t } from '#/locales';

import { usePointFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();
const formData = ref<MemberUserRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: usePointFormSchema(),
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
      const data = await formApi.getValues();
      const change = Number(data.changePoint);
      if (!Number.isInteger(change) || change <= 0) {
        ElMessage.error('变动积分必须为正整数');
        return;
      }
      if (Number(data.point) + change * data.changeType < 0) {
        ElMessage.error('变动后积分不能小于 0');
        return;
      }
      // 提交请求
      await updateUserPoint({
        id: data.id,
        point: data.changePoint * data.changeType,
      });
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
      const user = await getUser(data.id);
      if (!user) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = user;
      await formApi.setValues(formData.value);
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-1/2" :title="$t('ui.actionTitle.edit', ['用户积分'])">
    <Form class="mx-4" />
  </Modal>
</template>
