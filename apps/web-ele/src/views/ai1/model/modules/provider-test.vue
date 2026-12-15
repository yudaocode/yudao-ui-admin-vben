<script lang="ts" setup>
import type { AiModelProviderConnectRespVO } from '#/api/ai1/model/provider';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { formatMsDuration } from '@vben/utils';

import { ElAlert, ElDescriptions, ElDescriptionsItem } from 'element-plus';

import { testModelProvider } from '#/api/ai1/model/provider';
import { DictTag } from '#/components/dict-tag';

/** AI 模型供应商连通测试结果弹窗 */
defineOptions({ name: 'AiModelProviderTestForm' });

const providerName = ref(''); // 模型供应商名称
const result = ref<AiModelProviderConnectRespVO>(); // 测试结果

const [Modal, modalApi] = useVbenModal({
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      result.value = undefined;
      return;
    }
    // 发起连通测试
    const data = modalApi.getData() as undefined | { id: number; name: string };
    if (!data?.id) {
      return;
    }
    providerName.value = data.name;
    modalApi.lock();
    try {
      result.value = await testModelProvider(data.id);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal
    title="连通测试结果"
    class="w-[560px]"
    :show-confirm-button="false"
    cancel-text="关 闭"
  >
    <div class="min-h-[120px]">
      <template v-if="result">
        <!-- 连通结论 -->
        <ElAlert
          :type="result.connectable ? 'success' : 'error'"
          :title="result.connectable ? '连接成功' : '连接失败'"
          :closable="false"
          show-icon
        />
        <!-- 测试明细 -->
        <ElDescriptions :column="2" :label-width="100" border class="mt-3">
          <ElDescriptionsItem label="模型供应商">
            {{ providerName }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="耗时">
            {{ formatMsDuration(result.elapsedMs) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="HTTP 状态码">
            {{
              result.httpCode === 0
                ? '0（网络异常，未收到响应）'
                : (result.httpCode ?? '-')
            }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="是否连通">
            <DictTag
              :type="DICT_TYPE.INFRA_BOOLEAN_STRING"
              :value="result.connectable"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="测试过程" :span="2">
            <span class="whitespace-pre-wrap break-all">
              {{ result.message || '-' }}
            </span>
          </ElDescriptionsItem>
        </ElDescriptions>
      </template>
    </div>
  </Modal>
</template>
