import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 外协入库单行分页 Request VO */
export interface MesWmOutsourceReceiptLinePageReqVO extends PageParam {
  receiptId?: number; // 入库单编号
  itemId?: number; // 物料编号
}

/** MES 外协入库单行新增/修改 Request VO */
export interface MesWmOutsourceReceiptLineSaveReqVO {
  id?: number; // 编号
  receiptId: number; // 入库单编号
  itemId: number; // 物料编号
  quantity: number; // 入库数量
  productionDate?: number; // 生产日期
  expireDate?: number; // 有效期
  lotNumber?: string; // 生产批号
  iqcCheckFlag?: boolean; // 是否需要质检
  remark?: string; // 备注
}

/** MES 外协入库单行 Response VO */
export interface MesWmOutsourceReceiptLineRespVO {
  id: number; // 编号
  receiptId: number; // 入库单编号
  itemId: number; // 物料编号
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  quantity?: number; // 入库数量
  batchId?: number; // 批次编号
  batchCode?: string; // 批次编码
  productionDate?: number; // 生产日期
  expireDate?: number; // 有效期
  lotNumber?: string; // 生产批号
  iqcCheckFlag?: boolean; // 是否需要质检
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询外协入库单行分页 */
export function getOutsourceReceiptLinePage(
  params: MesWmOutsourceReceiptLinePageReqVO,
) {
  return requestClient.get<PageResult<MesWmOutsourceReceiptLineRespVO>>(
    '/mes/wm/outsource-receipt-line/page',
    { params },
  );
}

/** 查询外协入库单行详情 */
export function getOutsourceReceiptLine(id: number) {
  return requestClient.get<MesWmOutsourceReceiptLineRespVO>(
    `/mes/wm/outsource-receipt-line/get?id=${id}`,
  );
}

/** 新增外协入库单行 */
export function createOutsourceReceiptLine(
  data: MesWmOutsourceReceiptLineSaveReqVO,
) {
  return requestClient.post<number>(
    '/mes/wm/outsource-receipt-line/create',
    data,
  );
}

/** 修改外协入库单行 */
export function updateOutsourceReceiptLine(
  data: MesWmOutsourceReceiptLineSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/mes/wm/outsource-receipt-line/update',
    data,
  );
}

/** 删除外协入库单行 */
export function deleteOutsourceReceiptLine(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/outsource-receipt-line/delete?id=${id}`,
  );
}
