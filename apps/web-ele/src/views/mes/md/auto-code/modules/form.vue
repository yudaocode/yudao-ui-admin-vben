<!-- 编码规则新增和编辑表单 -->
<script lang="ts" setup>
import type {
  MesMdAutoCodeRuleRespVO,
  MesMdAutoCodeRuleSaveReqVO,
} from '#/api/mes/md/auto-code/rule';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createAutoCodeRule,
  getAutoCodeRule,
  updateAutoCodeRule,
} from '#/api/mes/md/auto-code/rule';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import PartList from './part-list.vue';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}编码规则`);
const formData = ref<Partial<MesMdAutoCodeRuleRespVO>>();

const [Form, formApi] = useVbenForm<MesMdAutoCodeRuleSaveReqVO>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

/** 清理未启用补齐时的补齐字段 */
function normalizeRuleData(data: MesMdAutoCodeRuleSaveReqVO) {
  if (!data.padded) {
    data.paddedChar = undefined;
    data.paddedMethod = undefined;
  }
  return data;
}

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const data = normalizeRuleData(await formApi.getValues());
      // 提交请求
      await (formData.value?.id
        ? updateAutoCodeRule(data)
        : createAutoCodeRule(data));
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
      formData.value = await getAutoCodeRule(data.id);
      await formApi.setValues(formData.value);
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
  <Modal :title="title" class="w-3/5">
    <Form class="mx-4" />
    <template v-if="formData?.id">
      <div class="mx-4 mt-4">
        <PartList :rule-id="formData.id" />
      </div>
    </template>
  </Modal>
</template>
