<script lang="ts" setup>
import type { FormInstance, UploadInstance, UploadProps } from 'element-plus';

import type { UploadData } from './upload';

import { reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElDialog,
  ElDivider,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElUpload,
} from 'element-plus';

import { uploadPermanentMaterial } from '#/api/mp/material';

import { beforeVideoUpload, UploadType } from './upload';

const props = withDefaults(
  defineProps<{
    accountId: number;
    open?: boolean;
  }>(),
  {
    open: false,
  },
);

const emit = defineEmits<{
  'update:open': [value: boolean];
  uploaded: [];
}>();

const uploadRules = {
  introduction: [
    { message: '请输入描述', required: true, trigger: 'blur' } as const,
  ],
  title: [{ message: '请输入标题', required: true, trigger: 'blur' } as const],
};

/** 关闭弹窗 */
function handleCancel() {
  emit('update:open', false);
}

const fileList = ref<any[]>([]);

const uploadData: UploadData = reactive({
  introduction: '',
  title: '',
  type: UploadType.Video,
});

const uploadFormRef = ref<FormInstance | null>(null);
const uploadVideoRef = ref<null | UploadInstance>(null);

/** 上传视频 */
async function submitVideo() {
  await uploadFormRef.value?.validate();
  uploadVideoRef.value?.submit();
}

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

    emit('update:open', false);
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
  <ElDialog
    :model-value="open"
    title="新建视频"
    width="600px"
    @close="handleCancel"
  >
    <template #footer>
      <ElButton @click="handleCancel">取消</ElButton>
      <ElButton type="primary" @click="submitVideo">确定</ElButton>
    </template>
    <ElUpload
      ref="uploadVideoRef"
      :auto-upload="false"
      :before-upload="beforeVideoUpload"
      :http-request="customRequest"
      :file-list="fileList"
      :limit="1"
      :multiple="true"
      class="mb-4"
    >
      <ElButton type="primary">
        <IconifyIcon icon="lucide:video" class="mr-1" />
        选择视频
      </ElButton>
    </ElUpload>
    <div class="mb-4 ml-1 text-sm text-gray-500">
      格式支持 MP4，文件大小不超过 10MB
    </div>

    <ElDivider />

    <ElForm
      ref="uploadFormRef"
      :model="uploadData"
      :rules="uploadRules"
      label-position="top"
    >
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="uploadData.title"
          placeholder="标题将展示在相关播放页面，建议填写清晰、准确、生动的标题"
        />
      </ElFormItem>
      <ElFormItem label="描述" prop="introduction">
        <ElInput
          v-model="uploadData.introduction"
          type="textarea"
          :rows="3"
          placeholder="介绍语将展示在相关播放页面，建议填写简洁明确、有信息量的内容"
        />
      </ElFormItem>
    </ElForm>
  </ElDialog>
</template>
