import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 租户分页 Request VO */
export interface TenantPageReqVO extends PageParam {
  name?: string; // 租户名
  contactName?: string; // 联系人
  contactMobile?: string; // 联系手机
  status?: number; // 租户状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 租户创建/修改 Request VO */
export interface TenantSaveReqVO {
  id?: number; // 租户编号
  name: string; // 租户名
  contactName: string; // 联系人
  contactMobile?: string; // 联系手机
  status: number; // 租户状态，参见 CommonStatusEnum 枚举
  websites?: string[]; // 绑定域名数组
  packageId: number; // 租户套餐编号
  expireTime: Date; // 过期时间
  accountCount: number; // 账号数量
  username?: string; // 用户账号，仅新增时需要
  password?: string; // 密码，仅新增时需要
}

/** 租户 Response VO */
export interface TenantRespVO {
  id: number; // 租户编号
  name: string; // 租户名
  contactName: string; // 联系人
  contactMobile?: string; // 联系手机
  status: number; // 租户状态，参见 CommonStatusEnum 枚举
  websites?: string[]; // 绑定域名数组
  packageId: number; // 租户套餐编号
  expireTime: Date; // 过期时间
  accountCount: number; // 账号数量
  createTime: Date; // 创建时间
}

/** 租户列表 */
export function getTenantPage(params: TenantPageReqVO) {
  return requestClient.get<PageResult<TenantRespVO>>('/system/tenant/page', {
    params,
  });
}

/** 获取租户精简信息列表 */
export function getSimpleTenantList() {
  return requestClient.get<Pick<TenantRespVO, 'id' | 'name'>[]>(
    '/system/tenant/simple-list',
  );
}

/** 查询租户详情 */
export function getTenant(id: number) {
  return requestClient.get<TenantRespVO>(`/system/tenant/get?id=${id}`);
}

/** 新增租户 */
export function createTenant(data: TenantSaveReqVO) {
  return requestClient.post<number>('/system/tenant/create', data);
}

/** 修改租户 */
export function updateTenant(data: TenantSaveReqVO) {
  return requestClient.put<boolean>('/system/tenant/update', data);
}

/** 删除租户 */
export function deleteTenant(id: number) {
  return requestClient.delete<boolean>(`/system/tenant/delete?id=${id}`);
}

/** 批量删除租户 */
export function deleteTenantList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/tenant/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出租户 */
export function exportTenant(params: TenantPageReqVO) {
  return requestClient.download('/system/tenant/export-excel', {
    params,
  });
}
