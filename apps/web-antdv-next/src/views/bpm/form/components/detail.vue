<!-- 流程表单详情弹窗 -->
<script lang="ts" setup>
import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import FormCreate from '@form-create/antdv-next';

import { getForm } from '#/api/bpm/form';
import { setPreviewConfAndFields } from '#/components/form-create';
import { useFormCreate } from '#/plugins/form-create';

useFormCreate(); // 按需安装 form-create，需在渲染表单之前

const formConfig = ref<any>({});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formConfig.value = await getForm(data.id);
      setPreviewConfAndFields(
        formConfig.value,
        formConfig.value.conf,
        formConfig.value.fields,
      );
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    class="w-2/5"
    title="流程表单详情"
    :styles="{
      body: { maxHeight: '100px' },
    }"
  >
    <FormCreate :option="formConfig.option" :rule="formConfig.rule" />
  </Modal>
</template>
