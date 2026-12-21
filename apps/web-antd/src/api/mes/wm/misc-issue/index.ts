import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 杂项出库单分页 Request VO */
export interface MesWmMiscIssuePageReqVO extends PageParam {
  code?: string; // 出库单编号
  name?: string; // 出库单名称
  type?: number; // 杂项类型
  sourceDocCode?: string; // 来源单据编号
  sourceDocType?: string; // 来源单据类型
  status?: number; // 状态
  issueDate?: string[]; // 出库日期范围
}

/** MES 杂项出库单新增/修改 Request VO */
export interface MesWmMiscIssueSaveReqVO {
  id?: number; // 编号
  code: string; // 出库单编号
  name: string; // 出库单名称
  type: number; // 杂项类型
  sourceDocType?: string; // 来源单据类型
  sourceDocId?: number; // 来源单据ID
  sourceDocCode?: string; // 来源单据编号
  issueDate: Date; // 出库日期
  remark?: string; // 备注
}

/** MES 杂项出库单 Response VO */
export interface MesWmMiscIssueRespVO {
  id: number; // 编号
  code: string; // 出库单编号
  name: string; // 出库单名称
  type: number; // 杂项类型
  sourceDocType?: string; // 来源单据类型
  sourceDocId?: number; // 来源单据ID
  sourceDocCode?: string; // 来源单据编号
  issueDate: Date; // 出库日期
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询杂项出库单分页 */
export function getMiscIssuePage(params: MesWmMiscIssuePageReqVO) {
  return requestClient.get<PageResult<MesWmMiscIssueRespVO>>(
    '/mes/wm/misc-issue/page',
    { params },
  );
}

/** 查询杂项出库单 */
export function getMiscIssue(id: number) {
  return requestClient.get<MesWmMiscIssueRespVO | null>(
    `/mes/wm/misc-issue/get?id=${id}`,
  );
}

/** 新增杂项出库单 */
export function createMiscIssue(data: MesWmMiscIssueSaveReqVO) {
  return requestClient.post<number>('/mes/wm/misc-issue/create', data);
}

/** 更新杂项出库单 */
export function updateMiscIssue(data: MesWmMiscIssueSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/misc-issue/update', data);
}

/** 删除杂项出库单 */
export function deleteMiscIssue(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/misc-issue/delete?id=${id}`);
}

/** 提交杂项出库单 */
export function submitMiscIssue(id: number) {
  return requestClient.put<boolean>(`/mes/wm/misc-issue/submit?id=${id}`);
}

/** 执行出库 */
export function finishMiscIssue(id: number) {
  return requestClient.put<boolean>(`/mes/wm/misc-issue/finish?id=${id}`);
}

/** 取消杂项出库单 */
export function cancelMiscIssue(id: number) {
  return requestClient.put<boolean>(`/mes/wm/misc-issue/cancel?id=${id}`);
}

/** 导出杂项出库单 Excel */
export function exportMiscIssue(params: MesWmMiscIssuePageReqVO) {
  return requestClient.download('/mes/wm/misc-issue/export-excel', { params });
}
