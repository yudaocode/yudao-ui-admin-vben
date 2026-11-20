<script lang="ts" setup>
import type { FilePreviewOptions } from '@vben/plugins/file-viewer';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { useFilePreviewMessages } from '@vben/plugins/file-viewer';

import FilePreview from './file-preview.vue';

defineOptions({ name: 'FilePreviewModal' });

const messages = useFilePreviewMessages();
const previewOptions = ref<FilePreviewOptions>(); // 当前预览的文件

const [Modal, modalApi] = useVbenModal({
  footer: false,
  onOpenChange(isOpen: boolean) {
    // 关闭时立即卸载预览，销毁 viewer 和当前文档
    const data = modalApi.getData() as FilePreviewOptions | undefined;
    previewOptions.value = isOpen && data ? { ...data } : undefined;
  },
});

const fullscreen = modalApi.useStore((state) => state.fullscreen); // 全屏时预览占满内容区

const title = computed(
  () => previewOptions.value?.fileName || messages.value.dialogTitle,
);
</script>

<template>
  <Modal :title="title" class="w-[1000px]">
    <FilePreview
      v-if="previewOptions"
      :downloadable="previewOptions.downloadable"
      :download-handler="previewOptions.downloadHandler"
      :file-name="previewOptions.fileName"
      :file-type="previewOptions.fileType"
      :height="fullscreen ? '100%' : 'min(68vh, 760px)'"
      :url="previewOptions.url"
    />
  </Modal>
</template>
