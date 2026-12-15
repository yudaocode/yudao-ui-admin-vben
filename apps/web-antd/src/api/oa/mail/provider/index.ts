import { requestClient } from '#/api/request';

/** 邮箱连接配置 */
export interface OaMailProviderConnectionConfig {
  host: string; // 服务器域名
  port: number; // 服务器端口
  sslEnable: boolean; // 是否开启 SSL
  starttlsEnable: boolean; // 是否开启 STARTTLS
}

/** OA 邮箱服务配置 */
export interface OaMailProviderRespVO {
  id?: number; // 服务配置编号
  name: string; // 名称
  imap: OaMailProviderConnectionConfig; // 收信连接
  smtp: OaMailProviderConnectionConfig; // 发信连接
  status: number; // 状态
}

/** 企业邮箱服务配置新增/修改 Request VO */
export interface OaMailProviderSaveReqVO {
  id?: number; // 服务配置编号
  name: string; // 名称
  imap: OaMailProviderConnectionConfig; // 收信连接
  smtp: OaMailProviderConnectionConfig; // 发信连接
  status: number; // 状态
}

/** 查询服务配置精简列表 */
export function getSimpleMailProviderList() {
  return requestClient.get<OaMailProviderRespVO[]>(
    '/oa/mail-provider/simple-list',
  );
}

/** 查询服务配置列表 */
export function getMailProviderList(status?: number) {
  return requestClient.get<OaMailProviderRespVO[]>('/oa/mail-provider/list', {
    params: { status },
  });
}

/** 查询服务配置 */
export function getMailProvider(id: number) {
  return requestClient.get<OaMailProviderRespVO>('/oa/mail-provider/get', {
    params: { id },
  });
}

/** 新增服务配置 */
export function createMailProvider(data: Partial<OaMailProviderSaveReqVO>) {
  return requestClient.post<number>('/oa/mail-provider/create', data);
}

/** 修改服务配置 */
export function updateMailProvider(data: Partial<OaMailProviderSaveReqVO>) {
  return requestClient.put<boolean>('/oa/mail-provider/update', data);
}

/** 删除服务配置 */
export function deleteMailProvider(id: number) {
  return requestClient.delete<boolean>('/oa/mail-provider/delete', {
    params: { id },
  });
}
