import type { UploadProps } from 'ant-design-vue';

import type { UploadRawFile } from '#/views/mp/hooks/use-upload';

import { computed } from 'vue';

import { useAccessStore } from '@vben/stores';

import { UploadType, useBeforeUpload } from '#/views/mp/hooks/use-upload';

const accessStore = useAccessStore();
const HEADERS = computed(() => ({
  Authorization: `Bearer ${accessStore.accessToken}`,
}));
const UPLOAD_URL = `${import.meta.env.VITE_BASE_URL}/admin-api/mp/material/upload-permanent`;

/** 上传素材时附带的表单字段 */
interface UploadData {
  introduction: string;
  title: string;
  type: UploadType;
}

/** 图片上传前校验 */
const beforeImageUpload: UploadProps['beforeUpload'] = function (
  rawFile: UploadRawFile,
) {
  return useBeforeUpload(UploadType.Image, 2)(rawFile);
};

/** 语音上传前校验 */
const beforeVoiceUpload: UploadProps['beforeUpload'] = function (
  rawFile: UploadRawFile,
) {
  return useBeforeUpload(UploadType.Voice, 2)(rawFile);
};

/** 视频上传前校验 */
const beforeVideoUpload: UploadProps['beforeUpload'] = function (
  rawFile: UploadRawFile,
) {
  return useBeforeUpload(UploadType.Video, 10)(rawFile);
};

export {
  beforeImageUpload,
  beforeVideoUpload,
  beforeVoiceUpload,
  HEADERS,
  UPLOAD_URL,
  type UploadData,
  UploadType,
};
