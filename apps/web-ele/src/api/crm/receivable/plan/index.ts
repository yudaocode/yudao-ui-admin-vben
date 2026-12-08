import type { PageParam, PageResult } from '@vben/request';

import type { CrmReceivableRespVO } from '#/api/crm/receivable';

import { requestClient } from '#/api/request';

/** CRM 回款计划分页 Request VO */
export interface CrmReceivablePlanPageReqVO extends PageParam {
  customerId?: number; // 客户编号
  contractNo?: string; // 合同编号
  contractId?: number; // 合同编号
  sceneType?: number; // 场景类型，参见 CrmSceneTypeEnum 枚举
  remindType?: number; // 提醒类型
}

/** CRM 回款计划 Response VO */
export interface CrmReceivablePlanRespVO {
  id: number; // 编号
  period: number; // 期数
  customerId: number; // 客户编号
  customerName: string; // 客户名字
  contractId: number; // 合同编号
  contractNo?: string; // 合同编号
  ownerUserId: number; // 负责人编号
  ownerUserName?: string; // 负责人
  returnTime: Date; // 计划回款日期
  returnType?: number; // 计划回款方式
  price: number; // 计划回款金额
  receivableId?: number; // 回款编号
  receivable?: CrmReceivableRespVO; // 回款信息
  remindDays: number; // 提前几天提醒
  remindTime: Date; // 提醒日期
  remark?: string; // 备注
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
  creator?: string; // 创建人
  creatorName?: string; // 创建人名字
}

/** CRM 回款计划新增/修改 Request VO */
export interface CrmReceivablePlanSaveReqVO {
  id?: number; // 编号
  customerId?: number; // 客户编号
  contractId: number; // 合同编号
  ownerUserId: number; // 负责人编号
  returnTime: Date; // 计划回款日期
  returnType?: number; // 回款方式
  price: number; // 计划回款金额
  remindDays?: number; // 提前几天提醒
  remark?: string; // 备注
}

/** 查询回款计划列表 */
export function getReceivablePlanPage(params: CrmReceivablePlanPageReqVO) {
  return requestClient.get<PageResult<CrmReceivablePlanRespVO>>(
    '/crm/receivable-plan/page',
    { params },
  );
}

/** 查询回款计划列表(按客户) */
export function getReceivablePlanPageByCustomer(
  params: CrmReceivablePlanPageReqVO,
) {
  return requestClient.get<PageResult<CrmReceivablePlanRespVO>>(
    '/crm/receivable-plan/page-by-customer',
    { params },
  );
}

/** 查询回款计划详情 */
export function getReceivablePlan(id: number) {
  return requestClient.get<CrmReceivablePlanRespVO>(
    '/crm/receivable-plan/get',
    { params: { id } },
  );
}

/** 查询回款计划下拉数据 */
export function getReceivablePlanSimpleList(
  customerId: number,
  contractId: number,
) {
  return requestClient.get<CrmReceivablePlanRespVO[]>(
    '/crm/receivable-plan/simple-list',
    {
      params: { customerId, contractId },
    },
  );
}

/** 新增回款计划 */
export function createReceivablePlan(data: CrmReceivablePlanSaveReqVO) {
  return requestClient.post<number>('/crm/receivable-plan/create', data);
}

/** 修改回款计划 */
export function updateReceivablePlan(data: CrmReceivablePlanSaveReqVO) {
  return requestClient.put<boolean>('/crm/receivable-plan/update', data);
}

/** 删除回款计划 */
export function deleteReceivablePlan(id: number) {
  return requestClient.delete<boolean>('/crm/receivable-plan/delete', {
    params: { id },
  });
}

/** 导出回款计划 Excel */
export function exportReceivablePlan(params: CrmReceivablePlanPageReqVO) {
  return requestClient.download('/crm/receivable-plan/export-excel', {
    params,
  });
}

/** 获得待回款提醒数量 */
export function getReceivablePlanRemindCount() {
  return requestClient.get<number>('/crm/receivable-plan/remind-count');
}
