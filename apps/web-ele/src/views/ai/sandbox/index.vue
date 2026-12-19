<!-- AI 沙箱：沙箱配置、沙箱实例 -->
<script lang="ts" setup>
import type { AiSandboxConfigRespVO } from '#/api/ai/sandbox';

import { ref } from 'vue';

import { DocAlert, Page } from '@vben/common-ui';

import { ElTabPane, ElTabs } from 'element-plus';

import ConfigList from './config/index.vue';
import InstanceList from './instance/index.vue';

defineOptions({ name: 'AiSandbox' });

const activeTab = ref('config'); // 当前页签：config 沙箱配置；instance 沙箱实例
const instanceConfigId = ref<number>(); // 沙箱实例页签预填的配置：从「查看容器」进入时带入

/** 查看容器：切到沙箱实例页签，按该配置筛选 */
function handleOpenInstance(config: AiSandboxConfigRespVO) {
  instanceConfigId.value = config.id;
  activeTab.value = 'instance';
}

/** 手动切换页签：直接点开沙箱实例时查看全部配置 */
function handleTabChange() {
  instanceConfigId.value = undefined;
}
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Agent 沙箱" url="https://doc.iocoder.cn/ai/sandbox/" />
    </template>
    <div class="flex h-full flex-col">
      <ElTabs
        v-model="activeTab"
        class="shrink-0"
        @tab-change="handleTabChange"
      >
        <ElTabPane label="沙箱配置" name="config" />
        <ElTabPane label="沙箱实例" name="instance" />
      </ElTabs>
      <div class="min-h-0 flex-1">
        <ConfigList
          v-if="activeTab === 'config'"
          @open-instance="handleOpenInstance"
        />
        <InstanceList
          v-else
          :key="instanceConfigId"
          :sandbox-config-id="instanceConfigId"
        />
      </div>
    </div>
  </Page>
</template>
