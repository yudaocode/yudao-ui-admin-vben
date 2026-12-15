import type { UploadProps } from 'ant-design-vue';

import type { UploadRawFile } from '#/views/mp/hooks/use-upload';

import { UploadType, useBeforeUpload } from '#/views/mp/hooks/use-upload';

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
  type UploadData,
  UploadType,
};
