import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 公众号账号分页 Request VO */
export interface MpAccountPageReqVO extends PageParam {
  name?: string; // 公众号名称，模糊匹配
  account?: string; // 公众号账号，模糊匹配
  appId?: string; // 公众号 appId，模糊匹配
}

/** 公众号账号创建 Request VO */
export interface MpAccountCreateReqVO {
  name: string; // 公众号名称
  account: string; // 公众号微信号
  appId: string; // 公众号 appId
  appSecret: string; // 公众号密钥
  token: string; // 公众号 token
  aesKey?: string; // 加密密钥
  remark?: string; // 备注
}

/** 公众号账号更新 Request VO */
export interface MpAccountUpdateReqVO extends MpAccountCreateReqVO {
  id: number; // 编号
}

/** 公众号账号 Response VO */
export interface MpAccountRespVO {
  name: string; // 公众号名称
  account: string; // 公众号微信号
  appId: string; // 公众号 appId
  appSecret: string; // 公众号密钥
  token: string; // 公众号 token
  aesKey?: string; // 加密密钥
  remark?: string; // 备注
  id: number; // 编号
  qrCodeUrl?: string; // 二维码图片URL
  createTime: Date; // 创建时间
}

/** 公众号账号精简信息 Response VO */
export interface MpAccountSimpleRespVO {
  id: number; // 编号
  name: string; // 公众号名称
}

/** 查询公众号账号分页 */
export function getAccountPage(params: MpAccountPageReqVO) {
  return requestClient.get<PageResult<MpAccountRespVO>>('/mp/account/page', {
    params,
  });
}

/** 查询公众号账号详情 */
export function getAccount(id: number) {
  return requestClient.get<MpAccountRespVO>(`/mp/account/get?id=${id}`);
}

/** 查询公众号账号精简列表 */
export function getSimpleAccountList() {
  return requestClient.get<MpAccountSimpleRespVO[]>(
    '/mp/account/list-all-simple',
  );
}

/** 新增公众号账号 */
export function createAccount(data: MpAccountCreateReqVO) {
  return requestClient.post<number>('/mp/account/create', data);
}

/** 修改公众号账号 */
export function updateAccount(data: MpAccountUpdateReqVO) {
  return requestClient.put<boolean>('/mp/account/update', data);
}

/** 删除公众号账号 */
export function deleteAccount(id: number) {
  return requestClient.delete<boolean>(`/mp/account/delete?id=${id}`);
}

/** 生成公众号账号二维码 */
export function generateAccountQrCode(id: number) {
  return requestClient.put<boolean>(`/mp/account/generate-qr-code?id=${id}`);
}

/** 清空公众号账号 API 配额 */
export function clearAccountQuota(id: number) {
  return requestClient.put<boolean>(`/mp/account/clear-quota?id=${id}`);
}
