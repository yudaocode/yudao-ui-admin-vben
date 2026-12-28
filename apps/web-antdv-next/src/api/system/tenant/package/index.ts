import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 租户套餐分页 Request VO */
export interface TenantPackagePageReqVO extends PageParam {
  name?: string; // 套餐名
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  createTime?: string[]; // 创建时间
}

/** 租户套餐创建/修改 Request VO */
export interface TenantPackageSaveReqVO {
  id?: number; // 套餐编号
  name: string; // 套餐名
  status: number; // 状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  menuIds: number[]; // 关联的菜单编号
}

/** 租户套餐 Response VO */
export interface TenantPackageRespVO {
  id: number; // 套餐编号
  name: string; // 套餐名
  status: number; // 状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  menuIds: number[]; // 关联的菜单编号
  createTime: Date; // 创建时间
}

/** 租户套餐精简 Response VO */
export interface TenantPackageSimpleRespVO {
  id: number; // 套餐编号
  name: string; // 套餐名
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 查询租户套餐分页 */
export function getTenantPackagePage(params: TenantPackagePageReqVO) {
  return requestClient.get<PageResult<TenantPackageRespVO>>(
    '/system/tenant-package/page',
    { params },
  );
}

/** 查询租户套餐 */
export function getTenantPackage(id: number) {
  return requestClient.get<TenantPackageRespVO>(
    `/system/tenant-package/get?id=${id}`,
  );
}

/** 新增租户套餐 */
export function createTenantPackage(data: TenantPackageSaveReqVO) {
  return requestClient.post<number>('/system/tenant-package/create', data);
}

/** 更新租户套餐 */
export function updateTenantPackage(data: TenantPackageSaveReqVO) {
  return requestClient.put<boolean>('/system/tenant-package/update', data);
}

/** 删除租户套餐 */
export function deleteTenantPackage(id: number) {
  return requestClient.delete<boolean>(
    `/system/tenant-package/delete?id=${id}`,
  );
}

/** 批量删除租户套餐 */
export function deleteTenantPackageList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/tenant-package/delete-list?ids=${ids.join(',')}`,
  );
}

/** 查询租户套餐精简列表 */
export function getSimpleTenantPackageList() {
  return requestClient.get<TenantPackageSimpleRespVO[]>(
    '/system/tenant-package/simple-list',
  );
}
