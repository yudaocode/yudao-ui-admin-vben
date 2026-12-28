import type { AxiosRequestConfig, PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** Axios 上传进度事件 */
export type AxiosProgressEvent = AxiosRequestConfig['onUploadProgress'];

/** 文件分页 Request VO */
export interface FilePageReqVO extends PageParam {
  path?: string; // 文件路径，模糊匹配
  type?: string; // 文件类型，模糊匹配
  createTime?: string[]; // 创建时间
}

/** 文件创建 Request VO */
export interface FileCreateReqVO {
  configId: number; // 文件配置编号
  path: string; // 文件路径
  name: string; // 原文件名
  url: string; // 文件 URL
  type?: string; // 文件 MIME 类型
  size?: number; // 文件大小
}

/** 文件 Response VO */
export interface FileRespVO {
  id: number; // 文件编号
  configId: number; // 配置编号
  path: string; // 文件路径
  name: string; // 原文件名
  url: string; // 文件 URL
  type?: string; // 文件 MIME 类型
  size: number; // 文件大小
  createTime: Date; // 创建时间
}

/** 文件预签名地址 Response VO */
export interface FilePresignedUrlRespVO {
  configId: number; // 文件配置编号
  uploadUrl: string; // 文件上传 URL
  url: string; // 文件 URL
  path: string; // 文件路径
}

/** 上传文件 Request VO */
export interface FileUploadReqVO {
  file: globalThis.File; // 文件附件
  directory?: string; // 文件目录
}

/** 查询文件分页 */
export function getFilePage(params: FilePageReqVO) {
  return requestClient.get<PageResult<FileRespVO>>('/infra/file/page', {
    params,
  });
}

/** 删除文件 */
export function deleteFile(id: number) {
  return requestClient.delete<boolean>(`/infra/file/delete?id=${id}`);
}

/** 批量删除文件 */
export function deleteFileList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/file/delete-list?ids=${ids.join(',')}`,
  );
}

/** 查询文件预签名地址 */
export function getFilePresignedUrl(name: string, directory?: string) {
  return requestClient.get<FilePresignedUrlRespVO>(
    '/infra/file/presigned-url',
    {
      params: { name, directory },
    },
  );
}

/** 新增文件 */
export function createFile(data: FileCreateReqVO) {
  return requestClient.post<number>('/infra/file/create', data);
}

/** 上传文件 */
export function uploadFile(
  data: FileUploadReqVO,
  onUploadProgress?: AxiosProgressEvent,
) {
  // 特殊：由于 upload 内部封装，即使 directory 为 undefined，也会传递给后端
  if (!data.directory) {
    delete data.directory;
  }
  return requestClient.upload<string>('/infra/file/upload', data, {
    onUploadProgress,
  });
}
