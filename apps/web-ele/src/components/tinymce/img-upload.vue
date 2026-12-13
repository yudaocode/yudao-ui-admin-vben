<script lang="ts" setup>
import type { UploadRequestOptions } from 'element-plus';

import { ref } from 'vue';

import { $t } from '@vben/locales';

import { ElButton, ElUpload } from 'element-plus';

defineOptions({ name: 'TinymceImageUpload' });

const props = defineProps<{
  disabled?: boolean; // 是否禁用
  fullscreen?: boolean; // 编辑器是否全屏：全屏时按钮固定定位，避免被全屏编辑器遮挡
  uploadImage: (file: File) => Promise<string>; // 上传图片，返回图片地址
}>();

const emit = defineEmits<{ done: [url: string] }>();

const uploading = ref(false); // 是否上传中

/** 逐个上传图片，成功后交给编辑器插入 */
async function customRequest(options: UploadRequestOptions) {
  uploading.value = true;
  try {
    const url = await props.uploadImage(options.file);
    emit('done', url);
    options.onSuccess(url);
  } catch (error: any) {
    options.onError(error);
  } finally {
    uploading.value = false;
  }
}
</script>

<template>
  <div :class="{ fullscreen }" class="tinymce-image-upload">
    <ElUpload
      :disabled="disabled"
      :http-request="customRequest"
      :show-file-list="false"
      accept=".jpg,.jpeg,.gif,.png,.webp"
      multiple
    >
      <ElButton :disabled="disabled" :loading="uploading" type="primary">
        {{ $t('ui.upload.imgUpload') }}
      </ElButton>
    </ElUpload>
  </div>
</template>

<style lang="scss" scoped>
.tinymce-image-upload {
  position: absolute;
  top: 4px;
  right: 10px;
  z-index: 20;

  &.fullscreen {
    position: fixed;
    z-index: 10000;
  }
}
</style>
