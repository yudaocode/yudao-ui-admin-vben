import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** OA 出差报销 */
export interface OaTravelReimbursementRespVO {
  id: number; // 编号
  no?: string; // 单据编号
  reason?: string; // 出差事由
  startTime?: Date | number; // 开始日期
  endTime?: Date | number; // 结束日期
  days?: number; // 出差天数
  travelApplyId?: number; // 关联出差申请编号
  travelApplyNo?: string; // 关联出差单号
  totalPrice?: number; // 报销总金额（元）
  payStatus?: boolean; // 支付状态，true 已支付
  status?: number; // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string; // 流程实例编号
  creator?: string; // 申请人编号
  creatorName?: string; // 申请人姓名
  deptId?: number; // 申请部门编号
  deptName?: string; // 申请部门
  createTime?: Date; // 创建时间
  remark?: string; // 备注
  items: OaTravelReimbursementItem[]; // 明细
  fileUrls: string[]; // 附件地址列表
}

/** 出差报销新增/修改 Request VO */
export interface OaTravelReimbursementSaveReqVO {
  id?: number; // 编号，新建时不传
  reason?: string; // 出差事由
  startTime?: Date | number; // 开始日期
  endTime?: Date | number; // 结束日期
  travelApplyId?: number; // 关联出差申请编号
  remark?: string; // 备注
  items: OaTravelReimbursementItem[]; // 费用明细
  fileUrls: string[]; // 附件地址列表
}

/** OA 出差报销费用明细 */
export interface OaTravelReimbursementItem {
  expenseType?: number; // 费用类型，字典 oa_expense_type
  expenseTime?: Date | number; // 发生日期
  departureCity?: string; // 出发地
  arrivalCity?: string; // 到达地
  price?: number; // 金额（元）
  description?: string; // 费用说明
}

/** 出差报销分页 Request VO */
export interface OaTravelReimbursementPageReqVO extends PageParam {
  no?: string; // 单据编号
  status?: number; // 审批状态
  deptId?: number; // 申请部门编号
  createTime?: string[]; // 创建时间
  payStatus?: boolean; // 支付状态
}

/** 查询本人出差报销分页 */
export function getTravelReimbursementPage(
  params: OaTravelReimbursementPageReqVO,
) {
  return requestClient.get<PageResult<OaTravelReimbursementRespVO>>(
    '/oa/travel-reimbursement/page',
    { params },
  );
}

/** 查询出差报销详情 */
export function getTravelReimbursement(id: number) {
  return requestClient.get<OaTravelReimbursementRespVO>(
    '/oa/travel-reimbursement/get',
    { params: { id } },
  );
}

/** 新增出差报销草稿 */
export function createTravelReimbursement(
  data: OaTravelReimbursementSaveReqVO,
) {
  return requestClient.post<number>('/oa/travel-reimbursement/create', data);
}

/** 更新出差报销草稿 */
export function updateTravelReimbursement(
  data: OaTravelReimbursementSaveReqVO,
) {
  return requestClient.put<boolean>('/oa/travel-reimbursement/update', data);
}

/** 提交出差报销 */
export function submitTravelReimbursement(id: number) {
  return requestClient.post<boolean>('/oa/travel-reimbursement/submit', { id });
}

/** 撤回出差报销 */
export function cancelTravelReimbursement(id: number) {
  return requestClient.put<boolean>('/oa/travel-reimbursement/cancel', null, {
    params: { id },
  });
}

/** 删除出差报销 */
export function deleteTravelReimbursement(id: number) {
  return requestClient.delete<boolean>('/oa/travel-reimbursement/delete', {
    params: { id },
  });
}
