<script lang="ts" setup>
import type { IotDeviceUpdateGroupReqVO } from '#/api/iot/device/device';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { updateDeviceGroup } from '#/api/iot/device/device';
import { $t } from '#/locales';

import { useGroupFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = '添加设备到分组';
const deviceIds = ref<number[]>([]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useGroupFormSchema(),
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
    // 提交表单
    const data = await formApi.getValues();
    try {
      await updateDeviceGroup({
        ids: deviceIds.value,
        groupIds: data.groupIds as number[],
      } as IotDeviceUpdateGroupReqVO);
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
      deviceIds.value = [];
      return;
    }
    // 加载数据
    const ids = modalApi.getData() as number[];
    if (ids) {
      deviceIds.value = ids;
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4" />
  </Modal>
</template>
