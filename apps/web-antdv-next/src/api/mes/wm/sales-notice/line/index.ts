import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 发货通知单行分页 Request VO */
export interface MesWmSalesNoticeLinePageReqVO extends PageParam {
  noticeId?: number; // 发货通知单编号
}

/** MES 发货通知单行新增/修改 Request VO */
export interface MesWmSalesNoticeLineSaveReqVO {
  id?: number; // 编号
  noticeId: number; // 发货通知单编号
  itemId: number; // 物料编号
  batchId?: number; // 批次编号
  batchCode?: string; // 批次号
  quantity: number; // 发货数量
  oqcCheckFlag: boolean; // 是否检验
  remark?: string; // 备注
}

/** MES 发货通知单行 Response VO */
export interface MesWmSalesNoticeLineRespVO {
  id: number; // 编号
  noticeId: number; // 发货通知单编号
  itemId: number; // 物料编号
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  batchId?: number; // 批次编号
  batchCode?: string; // 批次号
  quantity: number; // 发货数量
  oqcCheckFlag: boolean; // 是否检验
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询发货通知单行分页 */
export function getSalesNoticeLinePage(params: MesWmSalesNoticeLinePageReqVO) {
  return requestClient.get<PageResult<MesWmSalesNoticeLineRespVO>>(
    '/mes/wm/sales-notice-line/page',
    { params },
  );
}

/** 查询发货通知单行 */
export function getSalesNoticeLine(id: number) {
  return requestClient.get<MesWmSalesNoticeLineRespVO | null>(
    `/mes/wm/sales-notice-line/get?id=${id}`,
  );
}

/** 新增发货通知单行 */
export function createSalesNoticeLine(data: MesWmSalesNoticeLineSaveReqVO) {
  return requestClient.post<number>('/mes/wm/sales-notice-line/create', data);
}

/** 更新发货通知单行 */
export function updateSalesNoticeLine(data: MesWmSalesNoticeLineSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/sales-notice-line/update', data);
}

/** 删除发货通知单行 */
export function deleteSalesNoticeLine(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/sales-notice-line/delete?id=${id}`,
  );
}
