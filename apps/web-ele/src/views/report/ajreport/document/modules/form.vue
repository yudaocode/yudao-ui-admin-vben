<script lang="ts" setup>
import type { ReportAjReportApi } from '#/api/report/ajreport/report';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDocument,
  getDocument,
  updateDocument,
} from '#/api/report/ajreport/document';
import { $t } from '#/locales';

import { normalizeViewScope } from '../../components/view-scope';
import { useFormSchema } from '../data';

/** 数据报表（Excel、Word、PDF）的新增、编辑表单；基本信息和可见范围，设计内容在各类型设计器里 */
defineOptions({ name: 'ReportAjDocumentForm' });

const emit = defineEmits(['success']);
const formData = ref<ReportAjReportApi.Report>();
const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['报表'])
    : $t('ui.actionTitle.create', ['报表']),
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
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
      // 编辑时带回详情里的版本号、分组等不在表单里的字段
      const data = normalizeViewScope({
        groupName: '',
        ...formData.value,
        ...(await formApi.getValues()),
      } as ReportAjReportApi.Report);
      await (formData.value?.id ? updateDocument(data) : createDocument(data));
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
    const data = modalApi.getData() as ReportAjReportApi.Report;
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getDocument(data.id);
      // 接口可能返回空（已删除等）：提示并关闭弹窗，不回退默认值
      if (!detail) {
        ElMessage.error('报表不存在');
        await modalApi.close();
        return;
      }
      formData.value = detail;
      await formApi.setValues(detail);
    } catch {
      // 详情加载失败（已删除、无权限、超时等）：关闭弹窗，不能停在新增态误调新增接口
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal class="w-[640px]" :title="getTitle">
    <Form class="mx-4" />
  </Modal>
</template>
