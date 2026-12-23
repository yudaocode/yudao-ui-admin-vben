import { message } from 'ant-design-vue';
// TODO @xingyu：这种，要想办法全局共享起来么？

import { $t } from '#/locales';

/** 公众号素材上传类型枚举 */
export enum UploadType {
  Image = 'image', // 图片
  Video = 'video', // 视频
  Voice = 'voice', // 语音
}

interface UploadTypeConfig {
  allowTypes: string[];
  maxSizeMB: number;
  i18nKey: string;
}

export interface UploadRawFile {
  name: string;
  size: number;
  type: string;
}

const UPLOAD_CONFIGS: Record<UploadType, UploadTypeConfig> = {
  [UploadType.Image]: {
    allowTypes: [
      'image/jpeg',
      'image/png',
      'image/gif',
      'image/bmp',
      'image/jpg',
    ],
    maxSizeMB: 2,
    i18nKey: 'page.mp.upload.image',
  },
  [UploadType.Video]: {
    allowTypes: ['video/mp4'],
    maxSizeMB: 10,
    i18nKey: 'page.mp.upload.video',
  },
  [UploadType.Voice]: {
    allowTypes: [
      'audio/mp3',
      'audio/mpeg',
      'audio/wma',
      'audio/wav',
      'audio/amr',
    ],
    maxSizeMB: 2,
    i18nKey: 'page.mp.upload.voice',
  },
};

/** 生成按素材类型校验格式和大小的上传前回调 */
export function useBeforeUpload(type: UploadType, maxSizeMB?: number) {
  const fn = (rawFile: UploadRawFile): boolean => {
    const config = UPLOAD_CONFIGS[type];
    const finalMaxSize = maxSizeMB ?? config.maxSizeMB;

    // 格式不正确
    if (!config.allowTypes.includes(rawFile.type)) {
      const typeName = $t(config.i18nKey);
      message.error($t('page.mp.upload.invalidFormat', [typeName]));
      return false;
    }

    // 大小不正确
    if (rawFile.size / 1024 / 1024 > finalMaxSize) {
      const typeName = $t(config.i18nKey);
      message.error($t('page.mp.upload.maxSize', [typeName, finalMaxSize]));
      return false;
    }

    return true;
  };

  return fn;
}
