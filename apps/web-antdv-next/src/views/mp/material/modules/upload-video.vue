<script lang="ts" setup>
import type { FormInstance, UploadProps } from 'antdv-next';

import type { UploadData } from './upload';

import { reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Divider,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  TextArea,
  Upload,
} from 'antdv-next';

import { beforeVideoUpload, HEADERS, UPLOAD_URL, UploadType } from './upload';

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
const uploading = ref(false);
const selectedFile = ref<File>(); // 待上传的视频文件

/** 选择文件 */
const handleBeforeUpload: UploadProps['beforeUpload'] = function (file) {
  if (beforeVideoUpload?.(file as any, [file as any]) === false) {
    return Upload.LIST_IGNORE;
  }
  selectedFile.value = file as File;
  fileList.value = [file];
  return false;
};

/** 移除已选文件 */
function handleRemove() {
  selectedFile.value = undefined;
  fileList.value = [];
}

/** 上传视频 */
async function submitVideo() {
  await uploadFormRef.value?.validate();
  if (!selectedFile.value) {
    message.warning('请选择视频');
    return;
  }
  const formData = new FormData();
  formData.append('file', selectedFile.value);
  formData.append('type', uploadData.type);
  formData.append('title', uploadData.title);
  formData.append('introduction', uploadData.introduction);
  formData.append('accountId', String(props.accountId));
  uploading.value = true;
  try {
    const response = await fetch(UPLOAD_URL, {
      body: formData,
      headers: HEADERS.value,
      method: 'POST',
    });
    const res = await response.json();
    if (res?.code !== 0) {
      handleRemove();
      message.error(`上传出错：${res?.msg || '上传响应格式错误'}`);
      return;
    }
    // 清空上传时的各种数据
    handleRemove();
    uploadData.title = '';
    uploadData.introduction = '';
    emit('update:open', false);
    message.success('上传成功');
    emit('uploaded');
  } catch (error: any) {
    handleRemove();
    message.error(`上传失败: ${error?.message || '请重试'}`);
  } finally {
    uploading.value = false;
  }
}
</script>

<template>
  <Modal
    :open="open"
    title="新建视频"
    width="600px"
    :confirm-loading="uploading"
    @cancel="handleCancel"
    @ok="submitVideo"
  >
    <Upload
      :before-upload="handleBeforeUpload"
      :file-list="fileList"
      :max-count="1"
      class="mb-4"
      @remove="handleRemove"
    >
      <Button type="primary">
        <IconifyIcon icon="lucide:video" class="mr-1" />
        选择视频
      </Button>
    </Upload>
    <div class="mb-4 ml-1 text-sm text-gray-500">
      格式支持 MP4，文件大小不超过 10MB
    </div>

    <Divider />

    <Form
      ref="uploadFormRef"
      :model="uploadData"
      :rules="uploadRules"
      layout="vertical"
    >
      <FormItem label="标题" name="title">
        <Input
          v-model:value="uploadData.title"
          placeholder="标题将展示在相关播放页面，建议填写清晰、准确、生动的标题"
        />
      </FormItem>
      <FormItem label="描述" name="introduction">
        <TextArea
          v-model:value="uploadData.introduction"
          :rows="3"
          placeholder="介绍语将展示在相关播放页面，建议填写简洁明确、有信息量的内容"
        />
      </FormItem>
    </Form>
  </Modal>
</template>
