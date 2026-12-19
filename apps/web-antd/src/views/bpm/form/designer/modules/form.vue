<!-- 新增、复制和编辑流程表单 -->
<script lang="ts" setup>
import type { FcDesigner } from '@form-create/antd-designer';

import type { BpmFormRespVO, BpmFormSaveReqVO } from '#/api/bpm/form';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { message } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { createForm, updateForm } from '#/api/bpm/form';
import { encodeConf, encodeFields } from '#/components/form-create';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => {
  if (!formData.value?.id) {
    return '新增流程表单';
  }
  return editorAction.value === 'copy' ? '复制流程表单' : '编辑流程表单';
});
const designerComponent = ref<InstanceType<typeof FcDesigner>>();
const formData = ref<BpmFormRespVO>();
const editorAction = ref<string>();

const [Form, formApi] = useVbenForm({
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
      const data = (await formApi.getValues()) as BpmFormSaveReqVO;
      // 编码表单配置和表单字段
      data.conf = encodeConf(designerComponent);
      data.fields = encodeFields(designerComponent);
      if (formData.value?.id) {
        await (editorAction.value === 'copy'
          ? createForm(data)
          : updateForm(data));
      } else {
        await createForm(data);
      }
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
      designerComponent.value = undefined;
      return;
    }
    const data = modalApi.getData() as any;
    if (!data) {
      return;
    }
    modalApi.lock();
    try {
      // 设置表单设计器组件
      designerComponent.value = data.designer;
      formData.value = data.formConfig;
      editorAction.value = data.action;
      // 如果是复制，表单名称后缀添加 _copy ，id 置空
      if (editorAction.value === 'copy' && formData.value) {
        formData.value = {
          ...formData.value,
          name: `${formData.value.name}_copy`,
          id: undefined,
        };
      }
      if (formData.value) {
        await formApi.setValues(formData.value);
      }
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-4" />
  </Modal>
</template>
