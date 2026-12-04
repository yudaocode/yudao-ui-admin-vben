<script lang="ts" setup>
import type { ReportAjReportApi } from '#/api/report/ajreport/report';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { AJ_REPORT_TYPE } from '@vben/plugins/ajreport';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDashboard,
  getDashboard,
  updateDashboard,
} from '#/api/report/ajreport/dashboard';
import { $t } from '#/locales';

import { normalizeViewScope } from '../../components/view-scope';
import { useFormSchema } from '../data';

/** 大屏的新增、编辑表单：基本信息和可见范围，设计内容在大屏设计器里 */
defineOptions({ name: 'ReportAjDashboardForm' });

const emit = defineEmits(['success']);
const formData = ref<ReportAjReportApi.Report>();
const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['大屏'])
    : $t('ui.actionTitle.create', ['大屏']),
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
      // 编辑时带回详情里的版本号、分组等不在表单里的字段；大屏的类型固定 screen
      const data = normalizeViewScope({
        groupName: '',
        ...formData.value,
        ...(await formApi.getValues()),
        type: AJ_REPORT_TYPE.DASHBOARD,
      } as ReportAjReportApi.Report);
      await (formData.value?.id
        ? updateDashboard(data)
        : createDashboard(data));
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
      const detail = await getDashboard(data.id);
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
