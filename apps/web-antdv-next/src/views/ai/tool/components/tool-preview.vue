<!-- AI 工具只读预览：市场不含脚本代码，控制台含脚本代码；不触发试运行 -->
<script lang="ts" setup>
import type { AiToolRespVO } from '#/api/ai/tool';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';

import { Descriptions, DescriptionsItem } from 'antdv-next';

import { DictTag } from '#/components/dict-tag';

import { formatToolSchema } from '../data';

defineOptions({ name: 'AiToolPreview' });

const props = defineProps<{
  getTool?: (id: number) => Promise<AiToolRespVO>; // 获取工具详情的接口；不传时直接展示传入的数据
}>();

const tool = ref<AiToolRespVO>(); // 预览的工具

const [Modal, modalApi] = useVbenModal({
  showConfirmButton: false,
  cancelText: '关闭',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      tool.value = undefined;
      return;
    }
    const data = modalApi.getData() as AiToolRespVO | undefined;
    if (!data?.id || !props.getTool) {
      tool.value = data;
      return;
    }
    modalApi.lock();
    try {
      tool.value = await props.getTool(data.id);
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
  <Modal :title="tool?.name || '工具预览'" class="w-[720px]">
    <div class="min-h-[120px]">
      <Descriptions v-if="tool" :column="2" bordered size="small">
        <DescriptionsItem label="工具标识">{{ tool.code }}</DescriptionsItem>
        <DescriptionsItem label="脚本类型">
          <DictTag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="tool.type" />
        </DescriptionsItem>
        <DescriptionsItem label="分类">{{ tool.category }}</DescriptionsItem>
        <DescriptionsItem label="版本">{{ tool.version }}</DescriptionsItem>
        <DescriptionsItem label="调用前确认">
          {{ tool.needConfirm ? '需确认' : '直接调用' }}
        </DescriptionsItem>
        <DescriptionsItem label="状态">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="tool.status" />
        </DescriptionsItem>
        <DescriptionsItem label="描述" :span="2">
          <span class="whitespace-pre-wrap break-all">
            {{ tool.description }}
          </span>
        </DescriptionsItem>
        <DescriptionsItem label="入参 Schema" :span="2">
          <pre
            class="m-0 max-h-[200px] overflow-auto whitespace-pre-wrap break-all text-xs leading-[18px]"
            >{{ formatToolSchema(tool.inputSchema) }}</pre>
        </DescriptionsItem>
        <DescriptionsItem label="出参 Schema" :span="2">
          <pre
            class="m-0 max-h-[200px] overflow-auto whitespace-pre-wrap break-all text-xs leading-[18px]"
            >{{ formatToolSchema(tool.outputSchema) }}</pre>
        </DescriptionsItem>
        <DescriptionsItem v-if="tool.beanName" label="Bean 名称" :span="2">
          {{ tool.beanName }}
        </DescriptionsItem>
        <DescriptionsItem v-if="tool.scriptCode" label="脚本代码" :span="2">
          <pre
            class="m-0 max-h-[260px] overflow-auto whitespace-pre-wrap break-all text-xs leading-[18px]"
            >{{ tool.scriptCode }}</pre>
        </DescriptionsItem>
      </Descriptions>
    </div>
  </Modal>
</template>
