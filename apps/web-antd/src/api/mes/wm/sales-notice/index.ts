import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 发货通知单分页 Request VO */
export interface MesWmSalesNoticePageReqVO extends PageParam {
  code?: string; // 通知单编码
  name?: string; // 通知单名称
  salesOrderCode?: string; // 销售订单编号
  clientId?: number; // 客户编号
  status?: number; // 状态
}

/** MES 发货通知单新增/修改 Request VO */
export interface MesWmSalesNoticeSaveReqVO {
  id?: number; // 编号
  code: string; // 通知单编码
  name: string; // 通知单名称
  salesOrderCode?: string; // 销售订单编号
  clientId: number; // 客户编号
  salesDate: Date; // 发货日期
  recipientName?: string; // 收货人
  recipientTelephone?: string; // 联系方式
  recipientAddress?: string; // 收货地址
  remark?: string; // 备注
}

/** MES 发货通知单 Response VO */
export interface MesWmSalesNoticeRespVO {
  id: number; // 编号
  code: string; // 通知单编码
  name: string; // 通知单名称
  salesOrderCode?: string; // 销售订单编号
  clientId: number; // 客户编号
  clientCode?: string; // 客户编码
  clientName?: string; // 客户名称
  salesDate: Date; // 发货日期
  recipientName?: string; // 收货人
  recipientTelephone?: string; // 联系方式
  recipientAddress?: string; // 收货地址
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询发货通知单分页 */
export function getSalesNoticePage(params: MesWmSalesNoticePageReqVO) {
  return requestClient.get<PageResult<MesWmSalesNoticeRespVO>>(
    '/mes/wm/sales-notice/page',
    { params },
  );
}

/** 查询发货通知单 */
export function getSalesNotice(id: number) {
  return requestClient.get<MesWmSalesNoticeRespVO | null>(
    `/mes/wm/sales-notice/get?id=${id}`,
  );
}

/** 新增发货通知单 */
export function createSalesNotice(data: MesWmSalesNoticeSaveReqVO) {
  return requestClient.post<number>('/mes/wm/sales-notice/create', data);
}

/** 更新发货通知单 */
export function updateSalesNotice(data: MesWmSalesNoticeSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/sales-notice/update', data);
}

/** 删除发货通知单 */
export function deleteSalesNotice(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/sales-notice/delete?id=${id}`);
}

/** 提交发货通知单 */
export function submitSalesNotice(id: number) {
  return requestClient.put<boolean>(`/mes/wm/sales-notice/submit?id=${id}`);
}

/** 导出发货通知单 Excel */
export function exportSalesNotice(params: MesWmSalesNoticePageReqVO) {
  return requestClient.download('/mes/wm/sales-notice/export-excel', {
    params,
  });
}
