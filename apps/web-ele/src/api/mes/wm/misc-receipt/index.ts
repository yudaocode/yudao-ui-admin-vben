import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 杂项入库单分页 Request VO */
export interface MesWmMiscReceiptPageReqVO extends PageParam {
  code?: string; // 入库单编码
  name?: string; // 入库单名称
  type?: number; // 杂项类型
  sourceDocCode?: string; // 来源单据编号
  sourceDocType?: string; // 来源单据类型
  status?: number; // 状态
  receiptDate?: string[]; // 入库日期
}

/** MES 杂项入库单新增/修改 Request VO */
export interface MesWmMiscReceiptSaveReqVO {
  id?: number; // 编号
  code: string; // 入库单编码
  name: string; // 入库单名称
  type: number; // 杂项类型
  sourceDocType?: string; // 来源单据类型
  sourceDocId?: number; // 来源单据 ID
  sourceDocCode?: string; // 来源单据编码
  receiptDate: number; // 入库日期
  remark?: string; // 备注
}

/** MES 杂项入库单 Response VO */
export interface MesWmMiscReceiptRespVO {
  id: number; // 编号
  code?: string; // 入库单编码
  name?: string; // 入库单名称
  type?: number; // 杂项类型
  sourceDocType?: string; // 来源单据类型
  sourceDocId?: number; // 来源单据 ID
  sourceDocCode?: string; // 来源单据编码
  receiptDate?: number; // 入库日期
  status?: number; // 状态
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 查询杂项入库单分页 */
export function getMiscReceiptPage(params: MesWmMiscReceiptPageReqVO) {
  return requestClient.get<PageResult<MesWmMiscReceiptRespVO>>(
    '/mes/wm/misc-receipt/page',
    { params },
  );
}

/** 查询杂项入库单 */
export function getMiscReceipt(id: number) {
  return requestClient.get<MesWmMiscReceiptRespVO>(
    `/mes/wm/misc-receipt/get?id=${id}`,
  );
}

/** 新增杂项入库单 */
export function createMiscReceipt(data: MesWmMiscReceiptSaveReqVO) {
  return requestClient.post<number>('/mes/wm/misc-receipt/create', data);
}

/** 更新杂项入库单 */
export function updateMiscReceipt(data: MesWmMiscReceiptSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/misc-receipt/update', data);
}

/** 删除杂项入库单 */
export function deleteMiscReceipt(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/misc-receipt/delete?id=${id}`);
}

/** 提交审批 */
export function submitMiscReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/misc-receipt/submit?id=${id}`);
}

/** 执行入库 */
export function finishMiscReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/misc-receipt/finish?id=${id}`);
}

/** 取消杂项入库单 */
export function cancelMiscReceipt(id: number) {
  return requestClient.put<boolean>(`/mes/wm/misc-receipt/cancel?id=${id}`);
}

/** 导出杂项入库单 Excel */
export function exportMiscReceipt(params: MesWmMiscReceiptPageReqVO) {
  return requestClient.download('/mes/wm/misc-receipt/export-excel', {
    params,
  });
}
