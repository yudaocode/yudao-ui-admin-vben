import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 邮箱账号分页 Request VO */
export interface MailAccountPageReqVO extends PageParam {
  mail?: string; // 邮箱
  username?: string; // 用户名
}

/** 邮箱账号创建/修改 Request VO */
export interface MailAccountSaveReqVO {
  id?: number; // 编号
  mail: string; // 邮箱
  username: string; // 用户名
  password: string; // 密码
  host: string; // SMTP 服务器域名
  port: number; // SMTP 服务器端口
  sslEnable: boolean; // 是否开启 ssl
  starttlsEnable: boolean; // 是否开启 starttls
  timeout: number; // SMTP 读取超时，单位：毫秒，0 表示不限制
}

/** 邮箱账号 Response VO */
export interface MailAccountRespVO {
  id: number; // 编号
  mail: string; // 邮箱
  username: string; // 用户名
  password: string; // 密码
  host: string; // SMTP 服务器域名
  port: number; // SMTP 服务器端口
  sslEnable: boolean; // 是否开启 ssl
  starttlsEnable: boolean; // 是否开启 starttls
  timeout: number; // SMTP 读取超时，单位：毫秒，0 表示不限制
  createTime: Date; // 创建时间
}

/** 邮箱账号的精简 Response VO */
export interface MailAccountSimpleRespVO {
  id: number; // 邮箱编号
  mail: string; // 邮箱
}

/** 查询邮箱账号分页 */
export function getMailAccountPage(params: MailAccountPageReqVO) {
  return requestClient.get<PageResult<MailAccountRespVO>>(
    '/system/mail-account/page',
    { params },
  );
}

/** 查询邮箱账号详情 */
export function getMailAccount(id: number) {
  return requestClient.get<MailAccountRespVO>(
    `/system/mail-account/get?id=${id}`,
  );
}

/** 新增邮箱账号 */
export function createMailAccount(data: MailAccountSaveReqVO) {
  return requestClient.post<number>('/system/mail-account/create', data);
}

/** 修改邮箱账号 */
export function updateMailAccount(data: MailAccountSaveReqVO) {
  return requestClient.put<boolean>('/system/mail-account/update', data);
}

/** 删除邮箱账号 */
export function deleteMailAccount(id: number) {
  return requestClient.delete<boolean>(`/system/mail-account/delete?id=${id}`);
}

/** 批量删除邮箱账号 */
export function deleteMailAccountList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/mail-account/delete-list?ids=${ids.join(',')}`,
  );
}

/** 获得邮箱账号精简列表 */
export function getSimpleMailAccountList() {
  return requestClient.get<MailAccountSimpleRespVO[]>(
    '/system/mail-account/simple-list',
  );
}
