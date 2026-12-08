import type { PageParam, PageResult } from '@vben/request';

import type { CrmContractRespVO } from '#/api/crm/contract';

import { requestClient } from '#/api/request';

/** CRM 回款分页 Request VO */
export interface CrmReceivablePageReqVO extends PageParam {
  no?: string; // 回款编号
  planId?: number; // 回款计划编号
  customerId?: number; // 客户编号
  contractId?: number; // 合同编号
  sceneType?: number; // 场景类型，参见 CrmSceneTypeEnum 枚举
  auditStatus?: number; // 审批状态，参见 CrmAuditStatusEnum 枚举
}

/** CRM 回款 Response VO */
export interface CrmReceivableRespVO {
  id: number; // 编号
  no?: string; // 回款编号
  planId?: number; // 回款计划编号
  returnType?: number; // 回款方式
  price: number; // 回款金额
  returnTime: Date; // 计划回款日期
  customerId: number; // 客户编号
  customerName: string; // 客户名字
  contractId: number; // 合同编号
  contract?: CrmContractRespVO; // 合同信息
  ownerUserId?: number; // 负责人的用户编号
  ownerUserName?: string; // 负责人名字
  ownerUserDeptName?: string; // 负责人部门
  processInstanceId?: string; // 工作流编号
  auditStatus: number; // 审批状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
  creator?: string; // 创建人
  creatorName?: string; // 创建人名字
}

/** CRM 回款新增/修改 Request VO */
export interface CrmReceivableSaveReqVO {
  id?: number; // 编号
  ownerUserId: number; // 负责人编号
  customerId?: number; // 客户编号
  contractId: number; // 合同编号
  planId?: number; // 回款计划编号
  returnType?: number; // 回款方式，参见 CrmReceivableReturnTypeEnum 枚举
  price: number; // 回款金额
  returnTime: Date; // 回款日期
  remark?: string; // 备注
}

/** 查询回款列表 */
export function getReceivablePage(params: CrmReceivablePageReqVO) {
  return requestClient.get<PageResult<CrmReceivableRespVO>>(
    '/crm/receivable/page',
    { params },
  );
}

/** 查询回款列表，基于指定客户 */
export function getReceivablePageByCustomer(params: CrmReceivablePageReqVO) {
  return requestClient.get<PageResult<CrmReceivableRespVO>>(
    '/crm/receivable/page-by-customer',
    { params },
  );
}

/** 查询回款详情 */
export function getReceivable(id: number) {
  return requestClient.get<CrmReceivableRespVO>(`/crm/receivable/get?id=${id}`);
}

/** 新增回款 */
export function createReceivable(data: CrmReceivableSaveReqVO) {
  return requestClient.post<number>('/crm/receivable/create', data);
}

/** 修改回款 */
export function updateReceivable(data: CrmReceivableSaveReqVO) {
  return requestClient.put<boolean>('/crm/receivable/update', data);
}

/** 删除回款 */
export function deleteReceivable(id: number) {
  return requestClient.delete<boolean>(`/crm/receivable/delete?id=${id}`);
}

/** 导出回款 */
export function exportReceivable(params: CrmReceivablePageReqVO) {
  return requestClient.download('/crm/receivable/export-excel', { params });
}

/** 提交审核 */
export function submitReceivable(id: number) {
  return requestClient.put<boolean>(`/crm/receivable/submit?id=${id}`);
}

/** 获得待审核回款数量 */
export function getAuditReceivableCount() {
  return requestClient.get<number>('/crm/receivable/audit-count');
}
