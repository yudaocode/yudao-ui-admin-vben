<!-- 固件新增和编辑表单 -->
<script lang="ts" setup>
import type {
  IotOtaFirmwareCreateReqVO,
  IotOtaFirmwareRespVO,
} from '#/api/iot/ota/firmware';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createOtaFirmware,
  getOtaFirmware,
  updateOtaFirmware,
} from '#/api/iot/ota/firmware';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}固件`);
const formData = ref<IotOtaFirmwareRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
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
      const values = (await formApi.getValues()) as IotOtaFirmwareCreateReqVO;
      await (formData.value?.id
        ? updateOtaFirmware({
            id: formData.value.id,
            name: values.name,
            description: values.description,
          })
        : createOtaFirmware(values));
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
    const data = modalApi.getData() as IotOtaFirmwareRespVO;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const firmware = await getOtaFirmware(data.id);
      if (!firmware) {
        ElMessage.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = firmware;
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
    <Form class="mx-4" />
  </Modal>
</template>
