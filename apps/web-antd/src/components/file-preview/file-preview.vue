<script lang="ts" setup>
import type { FilePreviewDownloadHandler } from '@vben/plugins/file-viewer';

import { ref } from 'vue';

import { VbenLoading } from '@vben/common-ui';
import { useFileViewer } from '@vben/plugins/file-viewer';

import { Button, Empty, Result } from 'ant-design-vue';

defineOptions({ name: 'FilePreview' });

const props = withDefaults(
  defineProps<{
    downloadable?: boolean;
    /** 自定义下载：downloadable 为 true 时接管 viewer 的下载按钮，如 OA 下载前重新校验权限 */
    downloadHandler?: FilePreviewDownloadHandler;
    fileName?: string;
    fileType?: string;
    height?: string;
    url: string;
  }>(),
  {
    downloadable: false,
    downloadHandler: undefined,
    fileName: '',
    fileType: '',
    height: 'min(620px, 70vh)',
  },
);

const viewerRef = ref<HTMLDivElement>(); // viewer 挂载点
const {
  errorMessage,
  errorTitle,
  messages,
  reload,
  status,
  unsupportedMessage,
} = useFileViewer(props, viewerRef);
</script>

<template>
  <div
    class="relative box-border w-full min-w-0 max-w-full overflow-hidden rounded border border-solid border-border bg-accent"
    :style="{ height }"
  >
    <!-- viewer 挂载点：mountViewer 会在其上创建 Shadow DOM 并接管内容，不能放 Vue 子节点 -->
    <div ref="viewerRef" class="size-full"></div>
    <!-- 引擎加载、出错、无地址、受限格式时覆盖在挂载点上方；文档下载与解析进度由 viewer 自身展示 -->
    <div
      v-if="status !== 'loading' && status !== 'ready'"
      class="absolute inset-0 flex items-center justify-center overflow-auto bg-accent p-4"
    >
      <VbenLoading
        v-if="status === 'engine'"
        spinning
        :text="messages.engineLoading"
      />
      <Empty v-else-if="status === 'empty'" :description="messages.empty" />
      <Result
        v-else-if="status === 'unsupported'"
        status="info"
        :sub-title="unsupportedMessage"
        :title="messages.unsupportedTitle"
      />
      <Result
        v-else-if="errorTitle"
        status="warning"
        :sub-title="errorMessage"
        :title="errorTitle"
      >
        <template #extra>
          <Button type="primary" @click="reload">{{ messages.retry }}</Button>
        </template>
      </Result>
    </div>
  </div>
</template>
