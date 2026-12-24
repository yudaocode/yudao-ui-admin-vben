import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 快递公司分页 Request VO */
export interface DeliveryExpressPageReqVO extends PageParam {
  code?: string; // 快递公司编码
  name?: string; // 快递公司名称
  status?: number; // 状态（0正常 1停用）
  createTime?: string[]; // 创建时间
}

/** 快递公司 Response VO */
export interface DeliveryExpressRespVO {
  code: string; // 快递公司编码
  name: string; // 快递公司名称
  logo?: string; // 快递公司logo
  sort: number; // 排序
  status: number; // 状态
  id: number; // 编号
  createTime: Date; // 创建时间
}

/** 快递公司精简信息 Response VO */
export interface DeliveryExpressSimpleRespVO {
  id: number; // 编号
  name: string; // 快递公司名称
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 快递公司创建/修改 Request VO */
export interface DeliveryExpressSaveReqVO {
  id?: number; // 编号
  code: string; // 快递公司编码
  name: string; // 快递公司名称
  logo?: string; // 快递公司logo
  sort: number; // 排序
  status: number; // 状态
}

/** 快递公司 Excel 导出 Request VO */
export interface DeliveryExpressExportReqVO {
  code?: string; // 快递公司编码
  name?: string; // 快递公司名称
  status?: number; // 状态（0正常 1停用）
  createTime?: string[]; // 创建时间
}

/** 查询快递公司分页 */
export function getDeliveryExpressPage(params: DeliveryExpressPageReqVO) {
  return requestClient.get<PageResult<DeliveryExpressRespVO>>(
    '/trade/delivery/express/page',
    { params },
  );
}

/** 查询快递公司 */
export function getDeliveryExpress(id: number) {
  return requestClient.get<DeliveryExpressRespVO>(
    `/trade/delivery/express/get?id=${id}`,
  );
}

/** 查询快递公司精简列表 */
export function getSimpleDeliveryExpressList(status?: number) {
  return requestClient.get<DeliveryExpressSimpleRespVO[]>(
    '/trade/delivery/express/simple-list',
    { params: { status } },
  );
}

/** 新增快递公司 */
export function createDeliveryExpress(data: DeliveryExpressSaveReqVO) {
  return requestClient.post<number>('/trade/delivery/express/create', data);
}

/** 更新快递公司 */
export function updateDeliveryExpress(data: DeliveryExpressSaveReqVO) {
  return requestClient.put<boolean>('/trade/delivery/express/update', data);
}

/** 删除快递公司 */
export function deleteDeliveryExpress(id: number) {
  return requestClient.delete<boolean>(
    `/trade/delivery/express/delete?id=${id}`,
  );
}

/** 导出快递公司 Excel */
export function exportDeliveryExpress(params: DeliveryExpressExportReqVO) {
  return requestClient.download('/trade/delivery/express/export-excel', {
    params,
  });
}
