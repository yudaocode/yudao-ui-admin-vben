import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 外协入库单分页 Request VO */
export interface MesWmOutsourceReceiptPageReqVO extends PageParam {
  code?: string; // 入库单编码
  name?: string; // 入库单名称
  vendorId?: number; // 供应商编号
  receiptDate?: string[]; // 入库日期
  status?: number; // 状态
  workOrderCode?: string; // 外协工单编码
}

/** MES 外协入库单新增/修改 Request VO */
export interface MesWmOutsourceReceiptSaveReqVO {
  id?: number; // 编号
  code: string; // 入库单编码
  name: string; // 入库单名称
  workOrderId: number; // 外协工单编号
  vendorId: number; // 供应商编号
  receiptDate: Date; // 入库日期
  remark?: string; // 备注
}

/** MES 外协入库单 Response VO */
export interface MesWmOutsourceReceiptRespVO {
  id: number; // 编号
  code: string; // 入库单编码
  name?: string; // 入库单名称
  workOrderId?: number; // 外协工单编号
  workOrderCode?: string; // 外协工单编码
  vendorId?: number; // 供应商编号
  vendorName?: string; // 供应商名称
  receiptDate?: Date; // 入库日期
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询外协入库单分页 */
export function getOutsourceReceiptPage(
  params: MesWmOutsourceReceiptPageReqVO,
) {
  return requestClient.get<PageResult<MesWmOutsourceReceiptRespVO>>(
    '/mes/wm/outsource-receipt/page',
    { params },
  );
}

/** 查询外协入库单 */
export function getOutsourceReceipt(id: number) {
  return requestClient.get<MesWmOutsourceReceiptRespVO | null>(
    `/mes/wm/outsource-receipt/get?id=${id}`,
  );
}

/** 新增外协入库单 */
export function createOutsourceReceipt(data: MesWmOutsourceReceiptSaveReqVO) {
  return requestClient.post<number>('/mes/wm/outsource-receipt/create', data);
}

/** 更新外协入库单 */
export function updateOutsourceReceipt(data: MesWmOutsourceReceiptSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/outsource-receipt/update', data);
}

/** 删除外协入库单 */
export function deleteOutsourceReceipt(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/outsource-receipt/delete?id=${id}`,
  );
}

/** 提交外协入库单 */
export function submitOutsourceReceipt(id: number) {
  return requestClient.put<boolean>(
    `/mes/wm/outsource-receipt/submit?id=${id}`,
  );
}

/** 执行上架 */
export function stockOutsourceReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/outsource-receipt/stock?id=${id}`);
}

/** 完成入库 */
export function finishOutsourceReceipt(id: number) {
  return requestClient.put<boolean>(
    `/mes/wm/outsource-receipt/finish?id=${id}`,
  );
}

/** 取消外协入库单 */
export function cancelOutsourceReceipt(id: number) {
  return requestClient.put<boolean>(
    `/mes/wm/outsource-receipt/cancel?id=${id}`,
  );
}

/** 导出外协入库单 Excel */
export function exportOutsourceReceipt(params: MesWmOutsourceReceiptPageReqVO) {
  return requestClient.download('/mes/wm/outsource-receipt/export-excel', {
    params,
  });
}
