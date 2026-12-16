<!-- 图片选择 -->
<script lang="ts" setup>
import { ElImage, ElMessage } from 'element-plus';

import { useUpload } from '#/components/upload/use-upload';
import { $t } from '#/locales';
import Picture from '#/views/mall/promotion/kefu/asserts/picture.svg';

interface SelectedFile {
  file: File;
  uid: number;
}

const emits = defineEmits<{
  sendPicture: [url: string];
}>();

/** 选择并上传文件 */
async function selectAndUpload() {
  const files = await getFiles();
  if (!files.length) return;
  ElMessage.success($t('ui.upload.imgUploading'));
  const url = await useUpload().httpRequest(files[0]!.file);
  ElMessage.success($t('ui.upload.uploadSuccess'));
  emits('sendPicture', url);
}

/** 唤起文件选择窗口，取消选择时返回空列表 */
function getFiles(options = {}): Promise<SelectedFile[]> {
  const { multiple, accept, limit, fileSize } = {
    multiple: true,
    accept: 'image/jpeg, image/png, image/gif', // 默认选择图片
    limit: 1,
    fileSize: 500,
    ...options,
  };

  // 创建文件选择元素
  const input = document.createElement('input');
  input.type = 'file';
  input.style.display = 'none';
  if (multiple) input.multiple = true;
  if (accept) input.accept = accept;

  document.body.append(input);

  return new Promise((resolve, reject) => {
    // 取消选择不触发 change：移除元素并返回空列表
    input.addEventListener(
      'cancel',
      () => {
        input.remove();
        resolve([]);
      },
      { once: true },
    );
    input.addEventListener(
      'change',
      () => {
        const filesArray = [...(input.files ?? [])];
        input.remove();

        if (filesArray.length > limit) {
          reject(new Error(`超出上传数量限制，最多允许 ${limit} 个文件`));
          return;
        }
        const overSizedFiles = filesArray.filter(
          (file) => file.size / 1024 ** 2 > fileSize,
        );
        if (overSizedFiles.length > 0) {
          reject(new Error(`文件大小超出限制，单个文件最大允许 ${fileSize}MB`));
          return;
        }

        resolve(
          filesArray.map((file, index) => ({
            file,
            uid: Date.now() + index,
          })),
        );
      },
      { once: true },
    );
    input.click();
  });
}
</script>

<template>
  <div>
    <ElImage
      :src="Picture"
      :style="{ width: '35px', height: '35px', cursor: 'pointer' }"
      fit="contain"
      @click="selectAndUpload"
    />
  </div>
</template>
