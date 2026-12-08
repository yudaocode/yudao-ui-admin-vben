import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 文件客户端配置 */
export interface FileClientConfig {
  basePath?: string; // 基础路径
  host?: string; // 主机地址
  port?: number; // 主机端口
  username?: string; // 用户名
  password?: string; // 密码
  mode?: string; // 连接模式
  endpoint?: string; // 节点地址
  bucket?: string; // 存储 bucket
  accessKey?: string; // accessKey
  accessSecret?: string; // accessSecret
  enablePathStyleAccess?: boolean; // 是否 PathStyle 访问
  enablePublicAccess?: boolean; // 是否公开访问
  region?: string; // 区域
  domain?: string; // 自定义域名
}

/** 文件配置分页 Request VO */
export interface FileConfigPageReqVO extends PageParam {
  name?: string; // 配置名，模糊匹配
  storage?: number; // 存储器，参见 FileStorageEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 文件配置创建/修改 Request VO */
export interface FileConfigSaveReqVO {
  id?: number; // 编号
  name: string; // 配置名
  storage: number; // 存储器，参见 FileStorageEnum 枚举
  config: FileClientConfig; // 存储配置
  remark?: string; // 备注
}

/** 文件配置 Response VO */
export interface FileConfigRespVO {
  id: number; // 编号
  name: string; // 配置名
  storage: number; // 存储器，参见 FileStorageEnum 枚举
  master: boolean; // 是否为主配置
  config: FileClientConfig; // 存储配置
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 获得文件配置分页 */
export function getFileConfigPage(params: FileConfigPageReqVO) {
  return requestClient.get<PageResult<FileConfigRespVO>>(
    '/infra/file-config/page',
    {
      params,
    },
  );
}

/** 获得文件配置 */
export function getFileConfig(id: number) {
  return requestClient.get<FileConfigRespVO>(
    `/infra/file-config/get?id=${id}`,
  );
}

/** 更新文件配置为主配置 */
export function updateFileConfigMaster(id: number) {
  return requestClient.put<boolean>(
    `/infra/file-config/update-master?id=${id}`,
  );
}

/** 创建文件配置 */
export function createFileConfig(data: FileConfigSaveReqVO) {
  return requestClient.post<number>('/infra/file-config/create', data);
}

/** 更新文件配置 */
export function updateFileConfig(data: FileConfigSaveReqVO) {
  return requestClient.put<boolean>('/infra/file-config/update', data);
}

/** 删除文件配置 */
export function deleteFileConfig(id: number) {
  return requestClient.delete<boolean>(`/infra/file-config/delete?id=${id}`);
}

/** 批量删除文件配置 */
export function deleteFileConfigList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/file-config/delete-list?ids=${ids.join(',')}`,
  );
}

/** 测试文件配置 */
export function testFileConfig(id: number) {
  return requestClient.get<string>(`/infra/file-config/test?id=${id}`);
}
