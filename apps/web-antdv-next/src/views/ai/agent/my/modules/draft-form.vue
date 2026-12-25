<!-- AI Agent 智能创建：根据一段描述生成草稿，成功后交由 Agent 编排台检查、保存 -->
<script lang="ts" setup>
import type { AiAgentDraftRespVO } from '#/api/ai/agent';
import type { AiModelRespVO } from '#/api/ai/model';

import { onBeforeUnmount } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { useVbenForm } from '#/adapter/form';
import { generateAgentDraft } from '#/api/ai/agent';

import { useDraftFormSchema } from '../../data';

defineOptions({ name: 'AiAgentDraftForm' });

const emit = defineEmits<{ success: [draft: AiAgentDraftRespVO] }>(); // 交出生成的草稿

let controller: AbortController | undefined; // 进行中请求的取消控制器
let lastModelId: number | undefined; // 生成模型：重新打开时保留上次的选择（弹窗不随关闭销毁）

/** 默认选中第一个对话模型 */
async function handleModelsLoaded(list: AiModelRespVO[]) {
  const values = await formApi.getValues();
  if (!values.modelId && list.length > 0) {
    await formApi.setFieldValue('modelId', lastModelId ?? list[0]!.id);
  }
}

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 90,
  },
  layout: 'horizontal',
  schema: useDraftFormSchema(handleModelsLoaded),
  showDefaultActions: false,
});

/** 生成中：按钮 loading、输入禁用；仍允许关闭弹窗，关闭即丢弃请求 */
function setGenerating(generating: boolean) {
  modalApi.setState({ confirmLoading: generating });
  formApi.setState({ commonConfig: { disabled: generating } });
}

/** 取消等待中的草稿请求 */
function abort() {
  if (!controller) {
    return;
  }
  controller.abort();
  controller = undefined;
  setGenerating(false);
}

const [Modal, modalApi] = useVbenModal({
  confirmText: '生成草稿',
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    // 生成草稿：整份返回后一次交出；失败由请求封装提示，描述保持不变，可直接重试
    const values = await formApi.getValues();
    lastModelId = values.modelId;
    const current = new AbortController();
    controller = current;
    setGenerating(true);
    try {
      const draft = await generateAgentDraft(
        {
          description: values.description.trim(),
          modelId: values.modelId,
        },
        current.signal,
      );
      // 期间已关闭或重新打开弹窗：丢弃旧结果
      if (!current.signal.aborted) {
        await modalApi.close();
        emit('success', draft);
      }
    } finally {
      if (controller === current) {
        controller = undefined;
        setGenerating(false);
      }
    }
  },
  async onOpenChange(isOpen: boolean) {
    // 打开、关闭都丢弃旧请求
    abort();
    if (!isOpen) {
      return;
    }
    // 重置表单：清空描述和校验；生成模型保留上次的选择
    await formApi.resetForm();
    if (lastModelId) {
      await formApi.setFieldValue('modelId', lastModelId);
    }
  },
});

/** 卸载 */
onBeforeUnmount(abort);
</script>

<template>
  <Modal title="智能创建" class="w-[600px]">
    <Form class="mx-4" />
  </Modal>
</template>
