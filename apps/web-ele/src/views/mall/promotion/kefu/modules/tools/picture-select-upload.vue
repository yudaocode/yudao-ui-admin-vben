<!-- 图片选择 -->
<script lang="ts" setup>
import { ref } from 'vue';

import { ElImage, ElMessage } from 'element-plus';

import { useUpload } from '#/components/upload/use-upload';
import { $t } from '#/locales';
import Picture from '#/views/mall/promotion/kefu/asserts/picture.svg';

const emits = defineEmits<{
  sendPicture: [url: string];
}>();

const LIMIT = 1; // 单次上传最大文件数
const FILE_SIZE = 500; // 单个文件大小限制，单位 MB

const inputRef = ref<HTMLInputElement>();

/** 唤起图片选择窗口 */
function selectPicture() {
  inputRef.value?.click();
}

/** 校验并上传选中的图片；取消选择不派发 change，没有待结束的等待 */
async function handleChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  input.value = ''; // 清空后可再次选择同一张图片
  if (files.length === 0) {
    return;
  }
  if (files.length > LIMIT) {
    throw new Error(`超出上传数量限制，最多允许 ${LIMIT} 个文件`);
  }
  if (files.some((file) => file.size / 1024 ** 2 > FILE_SIZE)) {
    throw new Error(`文件大小超出限制，单个文件最大允许 ${FILE_SIZE}MB`);
  }
  ElMessage.success($t('ui.upload.imgUploading'));
  const url = await useUpload().httpRequest(files[0]!);
  ElMessage.success($t('ui.upload.uploadSuccess'));
  emits('sendPicture', url);
}
</script>

<template>
  <div>
    <ElImage
      :src="Picture"
      :style="{ width: '35px', height: '35px', cursor: 'pointer' }"
      fit="contain"
      @click="selectPicture"
    />
    <input
      ref="inputRef"
      type="file"
      accept="image/jpeg, image/png, image/gif"
      multiple
      hidden
      @change="handleChange"
    />
  </div>
</template>
