<!-- 招聘渠道新增和编辑表单 -->
<script lang="ts" setup>
import type {
  HrmRecruitChannelRespVO,
  HrmRecruitChannelSaveReqVO,
} from '#/api/hrm/recruit/channel';

import { computed, ref } from 'vue';

import { useVbenForm, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import {
  createRecruitChannel,
  getRecruitChannel,
  updateRecruitChannel,
} from '#/api/hrm/recruit/channel';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{
  success: [];
}>();
const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}招聘渠道`);
const formData = ref<HrmRecruitChannelRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 92,
  },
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
      const data = await formApi.getValues<HrmRecruitChannelSaveReqVO>();
      await (formData.value?.id
        ? updateRecruitChannel(data)
        : createRecruitChannel(data));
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
    const data = modalApi.getData() as HrmRecruitChannelRespVO;
    if (!data?.id) {
      await formApi.setValues({
        name: '',
        sort: 0,
        remark: '',
        systemFlag: false,
      });
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getRecruitChannel(data.id);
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
  <Modal :title="title" class="w-[620px]">
    <Form class="mx-4" />
  </Modal>
</template>
