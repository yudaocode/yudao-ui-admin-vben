<!-- 定时任务新增和编辑表单 -->
<script lang="ts" setup>
import type {
  AiAutomationRespVO,
  AiAutomationSaveReqVO,
} from '#/api/ai1/automation';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { AiAutomationTargetTypeEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createAutomation,
  getAutomation,
  updateAutomation,
} from '#/api/ai1/automation';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

defineOptions({ name: 'AiAutomationForm' });

const emit = defineEmits<{ success: [] }>();

const formData = ref<AiAutomationRespVO>();
const getTitle = computed(() =>
  formData.value?.id
    ? $t('ui.actionTitle.edit', ['定时任务'])
    : $t('ui.actionTitle.create', ['定时任务']),
);

const [Form, formApi] = useVbenForm({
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
  handleValuesChange: (_values, fieldsChanged) => {
    // 切换执行对象：两种对象的输入要求不同，清掉上一次的校验结果
    if (fieldsChanged.includes('targetType')) {
      formApi.clearValidation(['agentId', 'workflowId', 'inputPayload']);
    }
  },
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const { agentId, workflowId, ...values } = await formApi.getValues();
      const data = {
        ...values,
        targetId:
          values.targetType === AiAutomationTargetTypeEnum.AGENT
            ? agentId
            : workflowId,
      } as AiAutomationSaveReqVO;
      await (data.id ? updateAutomation(data) : createAutomation(data));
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
    const data = modalApi.getData() as undefined | { id?: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const automation = await getAutomation(data.id);
      // 任务已删除或不属于当前用户时，接口返回空
      if (!automation) {
        ElMessage.error('定时任务不存在');
        await modalApi.close();
        return;
      }
      formData.value = automation;
      const agent = automation.targetType === AiAutomationTargetTypeEnum.AGENT;
      await formApi.setValues({
        ...automation,
        agentId: agent ? automation.targetId : undefined,
        workflowId: agent ? undefined : automation.targetId,
      });
    } catch (error) {
      // 详情加载失败时关闭弹窗，避免以空表单误提交为新增
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="getTitle" class="w-[800px]">
    <Form class="mx-4" />
  </Modal>
</template>
