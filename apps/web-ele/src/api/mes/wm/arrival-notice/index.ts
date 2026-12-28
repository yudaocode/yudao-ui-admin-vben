import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 到货通知单分页 Request VO */
export interface MesWmArrivalNoticePageReqVO extends PageParam {
  code?: string; // 通知单编码
  name?: string; // 通知单名称
  purchaseOrderCode?: string; // 采购订单编号
  vendorId?: number; // 供应商编号
  arrivalDate?: string[]; // 到货日期
  status?: number; // 状态
}

/** MES 到货通知单新增/修改 Request VO */
export interface MesWmArrivalNoticeSaveReqVO {
  id?: number; // 编号
  code: string; // 通知单编码
  name: string; // 通知单名称
  purchaseOrderCode?: string; // 采购订单编号
  vendorId: number; // 供应商编号
  arrivalDate: Date; // 到货日期
  contactName?: string; // 联系人
  contactTelephone?: string; // 联系电话
  remark?: string; // 备注
}

/** MES 到货通知单 Response VO */
export interface MesWmArrivalNoticeRespVO {
  id: number; // 编号
  code: string; // 通知单编码
  name: string; // 通知单名称
  purchaseOrderCode?: string; // 采购订单编号
  vendorId: number; // 供应商编号
  vendorCode?: string; // 供应商编码
  vendorName?: string; // 供应商名称
  arrivalDate: Date; // 到货日期
  contactName?: string; // 联系人
  contactTelephone?: string; // 联系电话
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询到货通知单分页 */
export function getArrivalNoticePage(params: MesWmArrivalNoticePageReqVO) {
  return requestClient.get<PageResult<MesWmArrivalNoticeRespVO>>(
    '/mes/wm/arrival-notice/page',
    { params },
  );
}

/** 查询到货通知单 */
export function getArrivalNotice(id: number) {
  return requestClient.get<MesWmArrivalNoticeRespVO | null>(
    `/mes/wm/arrival-notice/get?id=${id}`,
  );
}

/** 新增到货通知单 */
export function createArrivalNotice(data: MesWmArrivalNoticeSaveReqVO) {
  return requestClient.post<number>('/mes/wm/arrival-notice/create', data);
}

/** 更新到货通知单 */
export function updateArrivalNotice(data: MesWmArrivalNoticeSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/arrival-notice/update', data);
}

/** 删除到货通知单 */
export function deleteArrivalNotice(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/arrival-notice/delete?id=${id}`,
  );
}

/** 提交到货通知单 */
export function submitArrivalNotice(id: number) {
  return requestClient.put<boolean>(`/mes/wm/arrival-notice/submit?id=${id}`);
}

/** 导出到货通知单 Excel */
export function exportArrivalNotice(params: MesWmArrivalNoticePageReqVO) {
  return requestClient.download('/mes/wm/arrival-notice/export-excel', {
    params,
  });
}
