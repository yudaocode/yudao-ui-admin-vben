<!-- 支付渠道新增和编辑表单 -->
<script lang="ts" setup>
import type { PayChannelRespVO } from '#/api/pay/channel';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';
import { $t } from '@vben/locales';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createChannel, getChannel, updateChannel } from '#/api/pay/channel';

import { useChannelFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}支付渠道`);
const formData = ref<any>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as PayChannelRespVO;
      data.config = JSON.stringify(data.config || {});
      await (data.id ? updateChannel(data) : createChannel(data));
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
    const { appId, code } = modalApi.getData() as {
      appId?: number;
      code?: string;
    };
    if (!appId || !code) {
      return;
    }
    // 按渠道类型准备默认配置，渠道尚未配置时作为新增的初始值
    formData.value = {
      appId,
      code,
      status: CommonStatusEnum.ENABLE,
      remark: '',
      feeRate: 0,
      config: {},
    };
    if (code.includes('alipay_')) {
      formData.value.config = {
        appId: undefined,
        serverUrl: undefined,
        signType: 'RSA2',
        mode: undefined,
        privateKey: undefined,
        alipayPublicKey: undefined,
        appCertContent: undefined,
        alipayPublicCertContent: undefined,
        rootCertContent: undefined,
        encryptType: '',
        encryptKey: undefined,
      };
    } else if (code.includes('mock')) {
      formData.value.config = {
        name: 'mock-conf',
      };
    } else if (code.includes('wallet')) {
      formData.value.config = {
        name: 'wallet-conf',
      };
    } else if (code.includes('wx')) {
      formData.value.config = {
        appId: undefined,
        mchId: undefined,
        apiVersion: undefined,
        mchKey: undefined,
        keyContent: undefined,
        privateKeyContent: undefined,
        certSerialNo: undefined,
        apiV3Key: undefined,
        publicKeyContent: undefined,
        publicKeyId: undefined,
      };
    }
    modalApi.lock();
    try {
      const res = await getChannel(appId, code);
      if (res) {
        formData.value = {
          ...res,
          config: JSON.parse(res.config),
        };
      }
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form :schema="useChannelFormSchema(formData?.code)" />
  </Modal>
</template>
