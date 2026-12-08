<script lang="ts" setup>
import type { AiMcpRespVO } from '#/api/ai1/mcp';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';

import { ElDescriptions, ElDescriptionsItem, ElDivider } from 'element-plus';

import { DictTag } from '#/components/dict-tag';
import { formatMcpDisplayUrl } from '#/views/ai1/utils/format';

import { getMcpTransportLabel } from '../data';
import ToolTable from './tool-table.vue';

/** MCP 只读预览：仅摘要与工具，不含请求头、配置，也不触发连接测试；数据由调用方按各自权限的接口获取（个人 get-my、控制台 get） */
defineOptions({ name: 'AiMcpPreview' });

const props = withDefaults(
  defineProps<{
    emptyText?: string; // 没有已发现工具时的提示
    getMcp: (id: number) => Promise<AiMcpRespVO>; // 获取 MCP 详情的接口
  }>(),
  {
    emptyText: '暂无已发现的工具',
  },
);

const preview = ref<AiMcpRespVO>(); // 预览的 MCP

const [Modal, modalApi] = useVbenModal({
  showConfirmButton: false,
  cancelText: '关闭',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      preview.value = undefined;
      return;
    }
    const data = modalApi.getData() as undefined | { id: number };
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      preview.value = await props.getMcp(data.id);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="MCP 预览" class="w-[720px]">
    <div class="min-h-[120px]">
      <template v-if="preview">
        <ElDescriptions :column="2" border>
          <ElDescriptionsItem label="MCP 名称">
            {{ preview.name }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="传输方式">
            {{ getMcpTransportLabel(preview.transport) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="服务地址">
            {{ formatMcpDisplayUrl(preview) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="状态">
            <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="preview.status" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="描述" :span="2">
            {{ preview.description || '-' }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <ElDivider content-position="left">
          工具列表（允许 {{ preview.allowedTools?.length ?? 0 }} / 已发现
          {{ preview.snapshotTools?.length ?? 0 }}）
        </ElDivider>
        <ToolTable
          :tools="preview.snapshotTools"
          :allowed-tools="preview.allowedTools"
          show-allowed
          :empty-text="emptyText"
        />
      </template>
    </div>
  </Modal>
</template>
