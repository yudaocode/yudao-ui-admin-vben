<!-- 数据流转规则新增和编辑表单 -->
<script lang="ts" setup>
import type {
  IotDataRuleRespVO,
  IotDataRuleSaveReqVO,
} from '#/api/iot/rule/data/rule';

import { computed, nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDataRule,
  getDataRule,
  updateDataRule,
} from '#/api/iot/rule/data/rule';
import { $t } from '#/locales';

import { useRuleFormSchema } from '../data';
import SourceConfigForm from './source-config-form.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () => `${formData.value?.id ? '编辑' : '新增'}数据流转规则`,
);
const formData = ref<IotDataRuleRespVO>();
const sourceConfigRef = ref<InstanceType<typeof SourceConfigForm>>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 100,
  },
  layout: 'horizontal',
  schema: useRuleFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    // 校验数据源配置
    try {
      await sourceConfigRef.value!.validate();
    } catch {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = (await formApi.getValues()) as IotDataRuleSaveReqVO;
      data.sourceConfigs = sourceConfigRef.value?.getData() || [];
      await (formData.value?.id ? updateDataRule(data) : createDataRule(data));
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
    const data = modalApi.getData();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      formData.value = await getDataRule(data.id);
      await formApi.setValues(formData.value);
      // 设置数据源配置
      await nextTick();
      sourceConfigRef.value?.setData(formData.value.sourceConfigs || []);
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
  <Modal class="w-4/5" :title="title">
    <Form class="mx-4" />
    <div class="mx-4 mt-4">
      <div class="mb-2 text-sm font-medium">数据源配置</div>
      <SourceConfigForm ref="sourceConfigRef" />
    </div>
  </Modal>
</template>
