import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 生产工单分页 Request VO */
export interface MesProWorkOrderPageReqVO extends PageParam {
  code?: string; // 工单编码
  name?: string; // 工单名称
  type?: number; // 工单类型
  orderSourceCode?: string; // 来源单据编号
  productId?: number; // 产品编号
  clientId?: number; // 客户编号
  status?: number; // 工单状态
  requestDate?: string[]; // 需求日期
}

/** MES 生产工单新增/修改 Request VO */
export interface MesProWorkOrderSaveReqVO {
  id?: number; // 编号
  code: string; // 工单编码
  name: string; // 工单名称
  type: number; // 工单类型
  orderSourceType: number; // 来源类型
  orderSourceCode?: string; // 来源单据编号
  productId: number; // 产品编号
  quantity: number; // 生产数量
  quantityProduced?: number; // 已生产数量
  quantityChanged?: number; // 调整数量
  quantityScheduled?: number; // 已排产数量
  clientId?: number; // 客户编号
  vendorId?: number; // 供应商编号
  batchCode?: string; // 批次号
  requestDate: number; // 需求日期
  parentId?: number; // 父工单编号
  remark?: string; // 备注
}

/** MES 生产工单 Response VO */
export interface MesProWorkOrderRespVO {
  id: number; // 编号
  code?: string; // 工单编码
  name?: string; // 工单名称
  type?: number; // 工单类型
  orderSourceType?: number; // 来源类型
  orderSourceCode?: string; // 来源单据编号
  productId?: number; // 产品编号
  productName?: string; // 产品名称
  productCode?: string; // 产品编码
  productSpecification?: string; // 规格型号
  unitMeasureName?: string; // 单位名称
  quantity?: number; // 生产数量
  quantityProduced?: number; // 已生产数量
  quantityChanged?: number; // 调整数量
  quantityScheduled?: number; // 已排产数量
  clientId?: number; // 客户编号
  clientCode?: string; // 客户编码
  clientName?: string; // 客户名称
  vendorId?: number; // 供应商编号
  vendorCode?: string; // 供应商编码
  vendorName?: string; // 供应商名称
  batchCode?: string; // 批次号
  requestDate?: number; // 需求日期
  parentId?: number; // 父工单编号
  parentCode?: string; // 父工单编码
  finishDate?: number; // 完成时间
  cancelDate?: number; // 取消时间
  status?: number; // 工单状态
  remark?: string; // 备注
  createTime: number; // 创建时间
}

/** 查询生产工单分页 */
export function getWorkOrderPage(params: MesProWorkOrderPageReqVO) {
  return requestClient.get<PageResult<MesProWorkOrderRespVO>>(
    '/mes/pro/work-order/page',
    { params },
  );
}

/** 查询生产工单 */
export function getWorkOrder(id: number) {
  return requestClient.get<MesProWorkOrderRespVO>(
    `/mes/pro/work-order/get?id=${id}`,
  );
}

/** 新增生产工单 */
export function createWorkOrder(data: MesProWorkOrderSaveReqVO) {
  return requestClient.post<number>('/mes/pro/work-order/create', data);
}

/** 更新生产工单 */
export function updateWorkOrder(data: MesProWorkOrderSaveReqVO) {
  return requestClient.put<boolean>('/mes/pro/work-order/update', data);
}

/** 删除生产工单 */
export function deleteWorkOrder(id: number) {
  return requestClient.delete<boolean>(`/mes/pro/work-order/delete?id=${id}`);
}

/** 导出生产工单 Excel */
export function exportWorkOrder(params: MesProWorkOrderPageReqVO) {
  return requestClient.download('/mes/pro/work-order/export-excel', { params });
}

/** 完成工单 */
export function finishWorkOrder(id: number) {
  return requestClient.put<boolean>(`/mes/pro/work-order/finish?id=${id}`);
}

/** 取消工单 */
export function cancelWorkOrder(id: number) {
  return requestClient.put<boolean>(`/mes/pro/work-order/cancel?id=${id}`);
}

/** 确认工单 */
export function confirmWorkOrder(id: number) {
  return requestClient.put<boolean>(`/mes/pro/work-order/confirm?id=${id}`);
}
