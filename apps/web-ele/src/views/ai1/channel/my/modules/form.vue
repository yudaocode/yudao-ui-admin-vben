<!-- AI 消息渠道表单：凭证配置随渠道类型切换 -->
<script lang="ts" setup>
import type { AiChannelRespVO, AiChannelSaveReqVO } from '#/api/ai1/channel';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createChannelMy,
  getChannelMy,
  updateChannelMy,
} from '#/api/ai1/channel';
import { $t } from '#/locales';

import { getDefaultChannelConfig, useFormSchema } from '../../data';

defineOptions({ name: 'AiChannelForm' });

const emit = defineEmits<{ success: [] }>();

const formData = ref<AiChannelRespVO>();
const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['消息渠道'])
    : $t('ui.actionTitle.create', ['消息渠道']),
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange: async (values, fieldsChanged) => {
    // 新增时切换渠道类型：清空凭证配置；编辑时类型不能修改
    if (!fieldsChanged.includes('type') || values.id) {
      return;
    }
    await formApi.setValues(
      { config: getDefaultChannelConfig(values.type) },
      false,
    );
    formApi.clearValidation();
  },
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as AiChannelSaveReqVO;
      await (data.id ? updateChannelMy(data) : createChannelMy(data));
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
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const channel = await getChannelMy(data.id);
      // 已删除或不属于自己的渠道，接口返回空
      if (!channel) {
        ElMessage.warning('该消息渠道不存在或已被删除');
        await modalApi.close();
        return;
      }
      formData.value = channel;
      await formApi.setValues({ ...channel, config: channel.config || {} });
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[620px]">
    <Form class="mx-4" />
  </Modal>
</template>
