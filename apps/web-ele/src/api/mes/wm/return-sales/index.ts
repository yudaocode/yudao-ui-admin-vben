import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 销售退货单分页 Request VO */
export interface MesWmReturnSalesPageReqVO extends PageParam {
  code?: string; // 退货单编号
  name?: string; // 退货单名称
  salesOrderCode?: string; // 销售订单编号
  clientId?: number; // 客户 ID
  status?: number; // 状态
  returnDate?: string[]; // 退货日期
}

/** MES 销售退货单新增/修改 Request VO */
export interface MesWmReturnSalesSaveReqVO {
  id?: number; // 编号
  code: string; // 退货单编号
  name: string; // 退货单名称
  salesOrderCode?: string; // 销售订单编号
  clientId: number; // 客户 ID
  returnDate: Date; // 退货日期
  returnReason: string; // 退货原因
  remark?: string; // 备注
}

/** MES 销售退货单 Response VO */
export interface MesWmReturnSalesRespVO {
  id: number; // 编号
  code: string; // 退货单编号
  name: string; // 退货单名称
  salesOrderCode?: string; // 销售订单编号
  clientId: number; // 客户 ID
  clientCode?: string; // 客户编码
  clientName?: string; // 客户名称
  clientNickname?: string; // 客户简称
  returnDate?: Date; // 退货日期
  returnReason?: string; // 退货原因
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询销售退货单分页 */
export function getReturnSalesPage(params: MesWmReturnSalesPageReqVO) {
  return requestClient.get<PageResult<MesWmReturnSalesRespVO>>(
    '/mes/wm/return-sales/page',
    { params },
  );
}

/** 查询销售退货单 */
export function getReturnSales(id: number) {
  return requestClient.get<MesWmReturnSalesRespVO | null>(
    `/mes/wm/return-sales/get?id=${id}`,
  );
}

/** 新增销售退货单 */
export function createReturnSales(data: MesWmReturnSalesSaveReqVO) {
  return requestClient.post<number>('/mes/wm/return-sales/create', data);
}

/** 更新销售退货单 */
export function updateReturnSales(data: MesWmReturnSalesSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/return-sales/update', data);
}

/** 删除销售退货单 */
export function deleteReturnSales(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/return-sales/delete?id=${id}`);
}

/** 提交销售退货单 */
export function submitReturnSales(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-sales/submit?id=${id}`);
}

/** 执行退货 */
export function finishReturnSales(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-sales/finish?id=${id}`);
}

/** 执行上架 */
export function stockReturnSales(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-sales/stock?id=${id}`);
}

/** 校验销售退货单每行明细数量之和是否等于退货数量 */
export function checkReturnSalesQuantity(id: number) {
  return requestClient.get<boolean>(
    `/mes/wm/return-sales/check-quantity?id=${id}`,
  );
}

/** 取消销售退货单 */
export function cancelReturnSales(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-sales/cancel?id=${id}`);
}

/** 导出销售退货单 Excel */
export function exportReturnSales(params: MesWmReturnSalesPageReqVO) {
  return requestClient.download('/mes/wm/return-sales/export-excel', {
    params,
  });
}
