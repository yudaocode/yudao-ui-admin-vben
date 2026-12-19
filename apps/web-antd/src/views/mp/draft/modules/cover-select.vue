<script lang="ts" setup>
import type { UploadFile, UploadProps } from 'ant-design-vue';

import type { MpDraftArticle } from '#/api/mp/draft';
import type { MpMaterialUploadRespVO } from '#/api/mp/material';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Button, Image, Modal, Upload } from 'ant-design-vue';

import { uploadPermanentMaterial } from '#/api/mp/material';
import { WxMaterialSelect } from '#/views/mp/components';
import { UploadType, useBeforeUpload } from '#/views/mp/hooks/use-upload';

import { parseCoverUploadChange } from './cover-upload';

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

const fileList = ref<UploadFile[]>([]);
const uploadData = computed(() => ({
  accountId: props.accountId,
  type: UploadType.Image,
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
function onBeforeUpload(file: UploadFile) {
  return useBeforeUpload(UploadType.Image, 2)(file as any);
}

/** 自定义上传：上传永久素材 */
const customRequest: UploadProps['customRequest'] = (options) => {
  const { file, onError, onProgress, onSuccess } = options;
  uploadPermanentMaterial(file as File, uploadData.value, (e) => {
    const percent = e.total ? Math.trunc((e.loaded / e.total) * 100) : 0;
    onProgress?.({ percent });
  })
    .then((res) => onSuccess?.(res))
    .catch(onError);
};

/** 上传状态处理 */
const onUploadChange: UploadProps['onChange'] = (info) => {
  fileList.value = info.fileList;
  const result = parseCoverUploadChange<MpMaterialUploadRespVO>(info);
  if (result.error) {
    onUploadError();
  } else if (result.response) {
    onUploadSuccess(result.response);
  }
};

/** 上传成功处理 */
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
    <div class="flex w-full flex-col items-center justify-center text-center">
      <Image
        v-if="newsItem.thumbUrl"
        class="max-h-[300px] w-[300px]"
        :src="newsItem.thumbUrl"
        :preview="false"
      />
      <IconifyIcon
        v-else
        icon="lucide:plus"
        class="border border-[#d9d9d9] text-center text-[28px] leading-[120px] text-[#8c939d]"
        :class="isFirst ? 'h-[120px] w-[230px]' : 'h-[120px] w-[120px]'"
      />
      <div class="m-[5px]">
        <div class="flex items-center justify-center">
          <Upload
            :custom-request="customRequest"
            :file-list="fileList"
            :before-upload="onBeforeUpload"
            @change="onUploadChange"
          >
            <template #default>
              <Button size="small" type="primary">本地上传</Button>
            </template>
          </Upload>
          <Button
            size="small"
            type="primary"
            class="ml-[5px]"
            @click="handleOpenDialog"
          >
            素材库选择
          </Button>
        </div>

        <div class="ml-[5px] mt-[5px] text-xs text-[#999]">
          支持 bmp/png/jpeg/jpg/gif 格式，大小不超过 2M
        </div>
      </div>
      <Modal
        v-model:open="dialogVisible"
        title="图片选择"
        width="65%"
        :footer="null"
      >
        <WxMaterialSelect
          type="image"
          :account-id="props.accountId"
          @select-material="onMaterialSelected"
        />
      </Modal>
    </div>
  </div>
</template>
