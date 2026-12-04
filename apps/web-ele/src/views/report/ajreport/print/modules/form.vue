<script lang="ts" setup>
import type { ReportAjPrintApi } from '#/api/report/ajreport/print';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { createBlankContent } from '@vben/plugins/ajreport';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createPrint,
  getPrint,
  updatePrint,
} from '#/api/report/ajreport/print';

import { useFormSchema } from '../data';

/** 打印模板的新增、编辑（基本信息）；版式与字段绑定在设计器里编辑，数据由调用方提供 */
defineOptions({ name: 'ReportAjPrintForm' });

const emit = defineEmits(['success']);
const formData = ref<ReportAjPrintApi.Print>();
const getTitle = computed(() =>
  formData.value?.id ? '编辑打印模板' : '新增打印模板',
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 110,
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
      const values = await formApi.getValues();
      if (formData.value?.id) {
        // 只提交基本信息：版式内容不回传，带回版本号
        await updatePrint({
          id: formData.value.id,
          code: formData.value.code,
          name: values.name,
          remark: values.remark,
          version: formData.value.version,
        });
        ElMessage.success('修改成功');
      } else {
        await createPrint({
          code: values.code,
          name: values.name,
          remark: values.remark,
          // 新增时生成 A4 空白画布，纸张、版式在设计器里编辑
          content: JSON.stringify(createBlankContent(210, 297)),
        });
        ElMessage.success('新增成功，可在列表点「设计」编辑版式');
      }
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData() as { id?: number };
    if (!data || !data.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getPrint(data.id);
      // 接口可能返回空（已删除等）：提示并关闭弹窗，不停在新增态
      if (!detail) {
        ElMessage.error('打印模板不存在');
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
  <Modal class="w-[620px]" :title="getTitle">
    <Form class="mx-4" />
  </Modal>
</template>
