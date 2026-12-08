import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 商机状态 Response VO */
export interface CrmBusinessStatusRespVO {
  id: number; // 状态组编号
  name: string; // 状态组名字
  deptIds: number[]; // 使用的部门编号
  deptNames: string[]; // 使用的部门名称
  creator: string; // 创建人
  createTime: Date; // 创建时间
  statuses: CrmBusinessStatusStatusRespVO[]; // 状态集合
}

/** 商机状态 */
export interface CrmBusinessStatusStatusRespVO {
  id: number; // 状态编号
  name: string; // 状态名
  percent: number; // 赢单率
  sort: number; // 排序
}

/** 商机状态组新增/修改 Request VO */
export interface CrmBusinessStatusSaveReqVO {
  id?: number; // 主键
  name: string; // 状态类型名
  deptIds?: number[]; // 使用的部门编号
  statuses: CrmBusinessStatusStatusSaveReqVO[]; // 商机状态集合
}

/** 商机状态 */
export interface CrmBusinessStatusStatusSaveReqVO {
  id?: number; // 状态编号
  name: string; // 状态名
  percent: number; // 赢单率
  sort?: number; // 排序
}

/** 商机状态表格行（前端独有：含默认结束状态的 endStatus、key） */
export interface BusinessStatusType {
  id?: number;
  name: string;
  percent?: number;
  endStatus?: number;
  key?: string;
}

/** 默认商机状态 */
export const DEFAULT_STATUSES = [
  {
    endStatus: 1,
    key: '结束',
    name: '赢单',
    percent: 100,
  },
  {
    endStatus: 2,
    key: '结束',
    name: '输单',
    percent: 0,
  },
  {
    endStatus: 3,
    key: '结束',
    name: '无效',
    percent: 0,
  },
] satisfies BusinessStatusType[];

/** 查询商机状态组列表 */
export function getBusinessStatusPage(params: PageParam) {
  return requestClient.get<PageResult<CrmBusinessStatusRespVO>>(
    '/crm/business-status/page',
    { params },
  );
}

/** 新增商机状态组 */
export function createBusinessStatus(data: CrmBusinessStatusSaveReqVO) {
  return requestClient.post<number>('/crm/business-status/create', data);
}

/** 修改商机状态组 */
export function updateBusinessStatus(data: CrmBusinessStatusSaveReqVO) {
  return requestClient.put<boolean>('/crm/business-status/update', data);
}

/** 查询商机状态类型详情 */
export function getBusinessStatus(id: number) {
  return requestClient.get<CrmBusinessStatusRespVO>(
    `/crm/business-status/get?id=${id}`,
  );
}

/** 删除商机状态 */
export function deleteBusinessStatus(id: number) {
  return requestClient.delete<boolean>(`/crm/business-status/delete?id=${id}`);
}

/** 获得商机状态组列表 */
export function getBusinessStatusTypeSimpleList() {
  return requestClient.get<CrmBusinessStatusRespVO[]>(
    '/crm/business-status/type-simple-list',
  );
}

/** 获得商机阶段列表 */
export function getBusinessStatusSimpleList(typeId: number) {
  return requestClient.get<CrmBusinessStatusStatusRespVO[]>(
    '/crm/business-status/status-simple-list',
    { params: { typeId } },
  );
}
