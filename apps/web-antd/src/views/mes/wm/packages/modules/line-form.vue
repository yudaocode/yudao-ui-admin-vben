<script lang="ts" setup>
import type {
  MesWmPackageLineRespVO,
  MesWmPackageLineSaveReqVO,
} from '#/api/mes/wm/packages/line';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  createPackageLine,
  getPackageLine,
  updatePackageLine,
} from '#/api/mes/wm/packages/line';
import { $t } from '#/locales';

import { useLineFormSchema } from '../data';

const emit = defineEmits(['success']);
const formData = ref<MesWmPackageLineRespVO>();
const packageId = ref<number>(); // 所属装箱单编号
const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['装箱明细'])
    : $t('ui.actionTitle.create', ['装箱明细']),
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: useLineFormSchema(),
  showDefaultActions: false,
  wrapperClass: 'grid-cols-2',
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    // 提交表单
    const data = (await formApi.getValues()) as MesWmPackageLineSaveReqVO;
    data.packageId = packageId.value as number;
    try {
      await (formData.value?.id
        ? updatePackageLine({ ...data, id: formData.value.id })
        : createPackageLine(data));
      // 关闭并提示
      await modalApi.close();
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
    // 加载数据
    const data = modalApi.getData() as { id?: number; packageId: number };
    packageId.value = data.packageId;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getPackageLine(data.id);
      // 设置到 values
      await formApi.setValues(formData.value);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-2/5">
    <Form />
  </Modal>
</template>
