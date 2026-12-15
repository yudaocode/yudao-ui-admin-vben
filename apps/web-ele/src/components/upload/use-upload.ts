import type {
  AxiosProgressEvent,
  FilePresignedUrlRespVO,
} from '#/api/infra/file';

import { useAppConfig } from '@vben/hooks';
import { $t } from '@vben/locales';
import { RequestClient } from '@vben/request';

import { ElMessage } from 'element-plus';

import { createFile, getFilePresignedUrl, uploadFile } from '#/api/infra/file';

const { apiURL } = useAppConfig(import.meta.env, import.meta.env.PROD);
// 预签名直传用独立客户端，不带令牌和租户头
const presignedUploadClient = new RequestClient();
// 直传不经过业务请求层，失败时在这里提示
presignedUploadClient.addResponseInterceptor({
  rejected: (error) => {
    ElMessage.error($t('ui.upload.uploadError'));
    throw error;
  },
});

/**
 * 上传类型
 */
enum UPLOAD_TYPE {
  // 客户端直接上传（只支持S3服务）
  CLIENT = 'client',
  // 客户端发送到后端上传
  SERVER = 'server',
}

/**
 * 上传钩子函数
 *
 * @param directory 上传目录
 * @param waitForFileRecord 前端直连上传时，等文件信息登记到后端（/infra/file/create）成功后才返回，登记失败按上传失败处理；
 *                          上传后马上查文件列表的调用方需要开启。默认不等待，后端上传模式不受影响
 * @returns 上传 URL 和自定义上传方法
 */
export function useUpload(
  directory?: string,
  { waitForFileRecord = false }: { waitForFileRecord?: boolean } = {},
) {
  // 后端上传地址
  const uploadUrl = getUploadUrl();
  // 是否使用前端直连上传
  const isClientUpload =
    UPLOAD_TYPE.CLIENT === import.meta.env.VITE_UPLOAD_TYPE;
  // 自定义上传方法：两种模式都返回文件访问地址，并透传上传进度
  async function httpRequest(
    file: File,
    onUploadProgress?: AxiosProgressEvent,
  ): Promise<string> {
    // 模式一：前端上传
    if (isClientUpload) {
      // 1.1 生成文件名称
      const fileName = await generateFileName(file);
      // 1.2 获取文件预签名地址
      const presignedInfo = await getFilePresignedUrl(fileName, directory);
      // 1.3 上传文件
      await presignedUploadClient.put(presignedInfo.uploadUrl, file, {
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        onUploadProgress,
      });
      // 1.4 记录文件信息到后端（默认异步；waitForFileRecord 时等登记完成）
      const record = createFile0(presignedInfo, file);
      if (waitForFileRecord) {
        await record;
      }
      return presignedInfo.url;
    }
    // 模式二：后端上传
    return uploadFile({ file, directory }, onUploadProgress);
  }

  return {
    uploadUrl,
    httpRequest,
  };
}

/**
 * 获得上传 URL
 */
export function getUploadUrl(): string {
  return `${apiURL}/infra/file/upload`;
}

/**
 * 创建文件信息
 *
 * @param vo 文件预签名信息
 * @param file 文件
 */
function createFile0(vo: FilePresignedUrlRespVO, file: File) {
  return createFile({
    configId: vo.configId,
    url: vo.url,
    path: vo.path,
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
  });
}

/**
 * 生成文件名称（使用算法SHA256）
 *
 * @param file 要上传的文件
 */
async function generateFileName(file: File) {
  // // 读取文件内容
  // const data = await file.arrayBuffer();
  // const wordArray = CryptoJS.lib.WordArray.create(data);
  // // 计算SHA256
  // const sha256 = CryptoJS.SHA256(wordArray).toString();
  // // 拼接后缀
  // const ext = file.name.slice(Math.max(0, file.name.lastIndexOf('.')));
  // return `${sha256}${ext}`;
  return file.name;
}
