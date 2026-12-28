<!-- 装箱明细新增和编辑表单 -->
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

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}装箱明细`);
const formData = ref<MesWmPackageLineRespVO>();
const packageId = ref<number>(); // 所属装箱单编号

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
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = (await formApi.getValues()) as MesWmPackageLineSaveReqVO;
      data.packageId = packageId.value as number;
      // 提交请求
      await (formData.value?.id
        ? updatePackageLine({ ...data, id: formData.value.id })
        : createPackageLine(data));
      await modalApi.close();
      // 发送操作成功的事件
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
    const data = modalApi.getData() as { id?: number; packageId: number };
    packageId.value = data.packageId;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getPackageLine(data.id);
      if (!detail) {
        message.warning('记录不存在或已删除');
        await modalApi.close();
        return;
      }
      formData.value = detail;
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
  <Modal :title="title" class="w-2/5">
    <Form />
  </Modal>
</template>
