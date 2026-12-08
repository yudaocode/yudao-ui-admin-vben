import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 社交客户端分页 Request VO */
export interface SocialClientPageReqVO extends PageParam {
  name?: string; // 应用名
  socialType?: number; // 社交平台的类型，参见 SocialTypeEnum 枚举
  userType?: number; // 用户类型，参见 UserTypeEnum 枚举
  clientId?: string; // 客户端编号
  status?: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 社交客户端创建/修改 Request VO */
export interface SocialClientSaveReqVO {
  id?: number; // 编号
  name: string; // 应用名
  socialType: number; // 社交平台的类型，参见 SocialTypeEnum 枚举
  userType: number; // 用户类型，参见 UserTypeEnum 枚举
  clientId: string; // 客户端编号
  clientSecret: string; // 客户端密钥
  agentId?: string; // 授权方的网页应用编号
  publicKey?: string; // publicKey 公钥
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 社交客户端 Response VO */
export interface SocialClientRespVO {
  id: number; // 编号
  name: string; // 应用名
  socialType: number; // 社交平台的类型，参见 SocialTypeEnum 枚举
  userType: number; // 用户类型，参见 UserTypeEnum 枚举
  clientId: string; // 客户端编号
  clientSecret: string; // 客户端密钥
  agentId?: string; // 授权方的网页应用编号
  publicKey?: string; // publicKey 公钥
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** 查询社交客户端分页 */
export function getSocialClientPage(params: SocialClientPageReqVO) {
  return requestClient.get<PageResult<SocialClientRespVO>>(
    '/system/social-client/page',
    { params },
  );
}

/** 查询社交客户端详情 */
export function getSocialClient(id: number) {
  return requestClient.get<SocialClientRespVO>(
    `/system/social-client/get?id=${id}`,
  );
}

/** 新增社交客户端 */
export function createSocialClient(data: SocialClientSaveReqVO) {
  return requestClient.post<number>('/system/social-client/create', data);
}

/** 修改社交客户端 */
export function updateSocialClient(data: SocialClientSaveReqVO) {
  return requestClient.put<boolean>('/system/social-client/update', data);
}

/** 删除社交客户端 */
export function deleteSocialClient(id: number) {
  return requestClient.delete<boolean>(`/system/social-client/delete?id=${id}`);
}

/** 批量删除社交客户端 */
export function deleteSocialClientList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/social-client/delete-list?ids=${ids.join(',')}`,
  );
}
