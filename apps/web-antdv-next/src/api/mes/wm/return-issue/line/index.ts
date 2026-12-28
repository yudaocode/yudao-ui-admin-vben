import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 生产退料单行分页 Request VO */
export interface MesWmReturnIssueLinePageReqVO extends PageParam {
  issueId?: number; // 退料单编号
}

/** MES 生产退料单行 Save Request VO */
export interface MesWmReturnIssueLineSaveReqVO {
  id?: number; // 行 ID
  issueId: number; // 退料单 ID
  itemId: number; // 物料 ID
  quantity: number; // 退料数量
  materialStockId?: number; // 库存记录 ID
  batchId?: number; // 批次 ID
  batchCode?: string; // 批次编码
  rqcCheckFlag: boolean; // 是否需要质检
  remark?: string; // 备注
}

/** MES 生产退料单行 Response VO */
export interface MesWmReturnIssueLineRespVO {
  id: number; // 行 ID
  issueId?: number; // 退料单 ID
  itemId?: number; // 物料 ID
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  materialStockId?: number; // 库存记录 ID
  quantity?: number; // 退料数量
  batchId?: number; // 批次 ID
  batchCode?: string; // 批次编码
  rqcCheckFlag?: boolean; // 是否需要质检
  qualityStatus?: number; // 质量状态
  rqcId?: number; // 退货检验单 ID
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 查询生产退料单行分页 */
export function getReturnIssueLinePage(params: MesWmReturnIssueLinePageReqVO) {
  return requestClient.get<PageResult<MesWmReturnIssueLineRespVO>>(
    '/mes/wm/return-issue-line/page',
    { params },
  );
}

/** 查询生产退料单行 */
export function getReturnIssueLine(id: number) {
  return requestClient.get<MesWmReturnIssueLineRespVO | null>(
    `/mes/wm/return-issue-line/get?id=${id}`,
  );
}

/** 新增生产退料单行 */
export function createReturnIssueLine(data: MesWmReturnIssueLineSaveReqVO) {
  return requestClient.post<number>('/mes/wm/return-issue-line/create', data);
}

/** 更新生产退料单行 */
export function updateReturnIssueLine(data: MesWmReturnIssueLineSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/return-issue-line/update', data);
}

/** 删除生产退料单行 */
export function deleteReturnIssueLine(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/return-issue-line/delete?id=${id}`,
  );
}
