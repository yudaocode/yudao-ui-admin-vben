<script lang="ts" setup>
import type { UploadProps } from 'element-plus';

import type { UploadData } from './upload';

import { reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { ElButton, ElMessage, ElUpload } from 'element-plus';

import { uploadPermanentMaterial } from '#/api/mp/material';

import { beforeImageUpload, beforeVoiceUpload, UploadType } from './upload';

const props = defineProps<{
  accountId: number;
  type: UploadType;
}>();

const emit = defineEmits<{
  uploaded: [];
}>();

const fileList = ref<any[]>([]);
const uploadData: UploadData = reactive({
  introduction: '',
  title: '',
  type: props.type,
});

/** 上传前检查 */
const onBeforeUpload =
  props.type === UploadType.Image ? beforeImageUpload : beforeVoiceUpload;

/** 自定义上传 */
const customRequest: UploadProps['httpRequest'] = async function (options) {
  try {
    const res = await uploadPermanentMaterial(options.file, {
      ...uploadData,
      accountId: props.accountId,
    });

    // 清空上传时的各种数据
    fileList.value = [];
    uploadData.title = '';
    uploadData.introduction = '';

    ElMessage.success('上传成功');
    emit('uploaded');
    return res;
  } catch (error) {
    fileList.value = [];
    throw error;
  }
};
</script>

<template>
  <ElUpload
    :before-upload="onBeforeUpload"
    :http-request="customRequest"
    :file-list="fileList"
    :multiple="true"
  >
    <ElButton type="primary">
      <IconifyIcon icon="lucide:upload" class="mr-1" />
      点击上传
    </ElButton>
    <template #file="{ file }">
      <div class="flex items-center">
        <span>{{ file.name }}</span>
        <ElButton type="primary" link size="small" @click="fileList = []">
          删除
        </ElButton>
      </div>
    </template>
  </ElUpload>
  <div v-if="$slots.default" class="ml-1 text-sm text-gray-500">
    <slot></slot>
  </div>
</template>
