<!-- 模型新增和编辑表单 -->
<script lang="ts" setup>
import type { AiModelRespVO, AiModelSaveReqVO } from '#/api/ai/model';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { AiModelInputModalityEnum, AiModelTypeEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createModel, getModel, updateModel } from '#/api/ai/model';
import { $t } from '#/locales';
import {
  buildReasoningFormValue,
  buildReasoningSaveData,
  validateReasoningFormValue,
} from '#/views/ai/utils';

import { useModelFormSchema } from '../data';
import ReasoningConfig from './reasoning-config.vue';

/** 模型弹窗的入参：修改时传 id；新增时可传入默认的供应商，例如模型页左侧选中的供应商 */
interface ModelFormData {
  id?: number;
  platform?: string;
  providerId?: number;
}

defineOptions({ name: 'ModelForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}模型`);
const formData = ref<AiModelRespVO>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 130,
  },
  layout: 'horizontal',
  schema: useModelFormSchema(),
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
      // 提交表单：复制一份再删除字段，避免提交失败后表单丢失聊天参数
      const values = await formApi.getValues();
      const { reasoningConfig, ...rest } = values;
      const data = { ...rest } as AiModelSaveReqVO;
      if (data.type === AiModelTypeEnum.CHAT) {
        // 思考配置：校验后转换为 reasoningConfig 整体提交
        const reasoningError = validateReasoningFormValue(reasoningConfig);
        if (reasoningError) {
          ElMessage.error(reasoningError);
          return;
        }
        Object.assign(data, buildReasoningSaveData(reasoningConfig));
      } else {
        delete data.temperature;
        delete data.topP;
        delete data.topK;
        delete data.contextTokens;
        delete data.maxOutputTokens;
        delete data.inputModalities;
        delete data.reasoningConfig;
      }
      await (formData.value?.id ? updateModel(data) : createModel(data));
      // 关闭并提示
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
    const data = modalApi.getData() as ModelFormData | undefined;
    // 新增：带上默认的供应商、平台
    if (!data?.id) {
      if (data?.providerId || data?.platform) {
        await formApi.setValues({
          providerId: data.providerId,
          platform: data.platform,
        });
      }
      return;
    }
    // 修改：加载数据
    modalApi.lock();
    try {
      formData.value = await getModel(data.id);
      // 输入模态：text 必选，保留已配置的 image、video
      const inputModalities = formData.value.inputModalities || [];
      formData.value.inputModalities = inputModalities.includes(
        AiModelInputModalityEnum.TEXT,
      )
        ? inputModalities
        : [AiModelInputModalityEnum.TEXT, ...inputModalities];
      // 设置到 values：思考配置转换为表单值
      await formApi.setValues({
        ...formData.value,
        reasoningConfig: buildReasoningFormValue(formData.value),
      });
    } catch {
      await modalApi.close();
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-1/2">
    <Form class="mx-4">
      <template #reasoningConfig="slotProps">
        <ReasoningConfig
          :model-value="slotProps.componentField.modelValue"
          :disabled="slotProps.disabled"
          @update:model-value="
            slotProps.componentField['onUpdate:modelValue']($event)
          "
        />
      </template>
    </Form>
  </Modal>
</template>
