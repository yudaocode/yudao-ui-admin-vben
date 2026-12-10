<script lang="ts" setup>
import type { AiRequestLogRespVO } from '#/api/ai1/request-log';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { useClipboard } from '@vueuse/core';
import { Button, Collapse, CollapsePanel, Empty, message } from 'antdv-next';

import { getRequestLog } from '#/api/ai1/request-log';
import { useDescription } from '#/components/description';

import { useDetailSchema } from '../data';

const detailData = ref<AiRequestLogRespVO>();
const loadFailed = ref(false); // 详情是否加载失败

const metadataText = computed(() => {
  const metadata = detailData.value?.responseMetadata;
  return metadata ? JSON.stringify(metadata, null, 2) : '';
}); // 格式化的响应元数据

const [Descriptions] = useDescription({
  bordered: true,
  column: 2,
  schema: useDetailSchema(),
});

const [Drawer, drawerApi] = useVbenDrawer({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      detailData.value = undefined;
      loadFailed.value = false;
      return;
    }
    // 加载数据
    const data = drawerApi.getData() as { id: number };
    if (!data?.id) {
      return;
    }
    drawerApi.lock();
    try {
      detailData.value = await getRequestLog(data.id);
    } catch {
      loadFailed.value = true;
    } finally {
      drawerApi.unlock();
    }
  },
});

const { copy } = useClipboard({ legacy: true });

/** 复制请求编号 */
async function handleCopy(text: string) {
  try {
    await copy(text);
    message.success('复制成功');
  } catch {
    message.error('复制失败');
  }
}
</script>

<template>
  <Drawer title="请求日志详情" class="w-[720px]">
    <Empty v-if="loadFailed" description="详情加载失败" />
    <template v-else-if="detailData">
      <Descriptions :data="detailData">
        <template #requestId="{ data }">
          <span class="font-mono">{{ data.requestId }}</span>
          <Button
            type="link"
            size="small"
            class="ml-2 !p-0"
            @click="handleCopy(data.requestId)"
          >
            <IconifyIcon icon="lucide:copy" class="mr-1 inline-block" />
            复制
          </Button>
        </template>
      </Descriptions>

      <Collapse class="mt-4">
        <CollapsePanel key="responseMetadata">
          <template #header>
            <span>响应元数据</span>
            <span v-if="!metadataText" class="ml-2 text-muted-foreground">
              （未取得）
            </span>
          </template>
          <pre
            v-if="metadataText"
            v-text="metadataText"
            class="m-0 max-h-[360px] overflow-auto whitespace-pre rounded bg-gray-50 p-3 font-mono text-xs dark:bg-gray-800"
          ></pre>
          <Empty v-else description="未取得响应元数据" />
        </CollapsePanel>
      </Collapse>
    </template>
  </Drawer>
</template>
