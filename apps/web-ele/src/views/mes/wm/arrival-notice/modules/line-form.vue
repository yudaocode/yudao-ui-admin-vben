<!-- 到货通知单行新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesWmArrivalNoticeLineRespVO,
  MesWmArrivalNoticeLineSaveReqVO,
} from '#/api/mes/wm/arrival-notice/line';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createArrivalNoticeLine,
  getArrivalNoticeLine,
  updateArrivalNoticeLine,
} from '#/api/mes/wm/arrival-notice/line';
import { $t } from '#/locales';

import { useLineFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}到货通知单行`,
);
const formData = ref<MesWmArrivalNoticeLineRespVO>();
const noticeId = ref<number>(); // 所属通知单编号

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
  wrapperClass: 'grid-cols-3',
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
      const data =
        (await formApi.getValues()) as MesWmArrivalNoticeLineSaveReqVO;
      data.noticeId = noticeId.value as number;
      // 提交请求
      await (formData.value?.id
        ? updateArrivalNoticeLine({ ...data, id: formData.value.id })
        : createArrivalNoticeLine(data));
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
    const data = modalApi.getData() as { id?: number; noticeId: number };
    noticeId.value = data.noticeId;
    if (!data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getArrivalNoticeLine(data.id);
      if (!detail) {
        ElMessage.warning('记录不存在或已删除');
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
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
  </Modal>
</template>
