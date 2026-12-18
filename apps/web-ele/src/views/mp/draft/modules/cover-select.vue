<script lang="ts" setup>
import type { UploadFiles, UploadProps, UploadRawFile } from 'element-plus';

import type { MpDraftArticle } from '#/api/mp/draft';
import type { MpMaterialUploadRespVO } from '#/api/mp/material';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElDialog, ElImage, ElUpload } from 'element-plus';

import { uploadPermanentMaterial } from '#/api/mp/material';
import { WxMaterialSelect } from '#/views/mp/components';
import { UploadType, useBeforeUpload } from '#/views/mp/hooks/use-upload';

const props = defineProps<{
  accountId: number;
  isFirst: boolean;
  modelValue: MpDraftArticle;
}>();

const emit = defineEmits<{
  'update:modelValue': [value: MpDraftArticle];
}>();

const newsItem = computed<MpDraftArticle>({
  get() {
    return props.modelValue;
  },
  set(val) {
    emit('update:modelValue', val);
  },
});

const dialogVisible = ref(false);

const fileList = ref<UploadFiles>([]);
interface UploadData {
  type: UploadType;
  accountId: number;
}
const uploadData = computed<UploadData>(() => ({
  type: UploadType.Image,
  accountId: props.accountId,
}));

/** 打开素材选择弹窗 */
function handleOpenDialog() {
  dialogVisible.value = true;
}

/** 素材选择完成事件 */
function onMaterialSelected(item: any) {
  dialogVisible.value = false;
  newsItem.value.thumbMediaId = item.mediaId;
  newsItem.value.thumbUrl = item.url;
}

/** 上传前校验 */
const onBeforeUpload: UploadProps['beforeUpload'] = (file: UploadRawFile) =>
  useBeforeUpload(UploadType.Image, 2)(file as any);

/** 自定义上传：上传永久素材 */
const httpRequest: UploadProps['httpRequest'] = (options) =>
  uploadPermanentMaterial(options.file, uploadData.value, (e) => {
    const percent = e.total ? Math.trunc((e.loaded / e.total) * 100) : 0;
    options.onProgress(
      Object.assign(
        new ProgressEvent('progress', {
          lengthComputable: true,
          loaded: e.loaded,
          total: e.total ?? 0,
        }),
        { percent },
      ),
    );
  });

/** 上传成功后设置草稿封面 */
function onUploadSuccess(res: MpMaterialUploadRespVO) {
  // 重置上传文件的表单
  fileList.value = [];
  // 设置草稿的封面字段
  newsItem.value.thumbMediaId = res.mediaId;
  newsItem.value.thumbUrl = res.url;
}

/** 上传失败处理 */
function onUploadError() {
  fileList.value = [];
}
</script>

<template>
  <div>
    <p>封面:</p>
    <div
      class="inline-flex w-full flex-col items-center justify-center text-center"
    >
      <ElImage
        v-if="newsItem.thumbUrl"
        class="max-h-[300px] w-[300px]"
        :src="newsItem.thumbUrl"
        fit="contain"
      />
      <IconifyIcon
        v-else
        icon="lucide:plus"
        class="border border-[#d9d9d9] text-center text-[28px] leading-[120px] text-[#8c939d]"
        :class="isFirst ? 'h-[120px] w-[230px]' : 'h-[120px] w-[120px]'"
      />
      <div class="m-1.5">
        <ElUpload
          :http-request="httpRequest"
          multiple
          :limit="1"
          :file-list="fileList"
          :before-upload="onBeforeUpload"
          :on-error="onUploadError"
          :on-success="onUploadSuccess"
        >
          <template #trigger>
            <ElButton size="small" type="primary">本地上传</ElButton>
          </template>
          <ElButton
            size="small"
            type="primary"
            @click="handleOpenDialog"
            class="ml-1.5"
          >
            素材库选择
          </ElButton>
          <template #tip>
            <div class="ml-1.5">
              支持 bmp/png/jpeg/jpg/gif 格式，大小不超过 2M
            </div>
          </template>
        </ElUpload>
      </div>
      <ElDialog
        title="选择图片"
        v-model="dialogVisible"
        width="80%"
        append-to-body
        destroy-on-close
      >
        <WxMaterialSelect
          type="image"
          :account-id="accountId"
          @select-material="onMaterialSelected"
        />
      </ElDialog>
    </div>
  </div>
</template>
