import { requestClient } from '#/api/request';

/** FMS 财务参数更新 Request VO */
export interface FmsFinanceParameterUpdateReqVO {
  accountSetId: number; // 账套编号
  standard: number; // 会计制度
  level: number; // 科目层级
  subjectCodeRule: string; // 科目编码规则
  ledgerBalanceMode: number; // 账簿余额方向模式
  voucherReviewRequired: boolean; // 结账前是否要求凭证审核
}

/** FMS 财务参数 Response VO */
export interface FmsFinanceParameterRespVO {
  accountSetId: number; // 账套编号
  level: number; // 科目层级
  subjectCodeRule: string; // 科目编码规则
  ledgerBalanceMode: number; // 账簿余额方向模式
  voucherReviewRequired: boolean; // 结账前是否要求凭证审核
}

/** 查询财务参数（账套没有财务参数时返回 null） */
export function getFinanceParameter(accountSetId: number) {
  return requestClient.get<FmsFinanceParameterRespVO | null>(
    '/fms/config/finance-parameter/get',
    { params: { accountSetId } },
  );
}

/** 修改财务参数 */
export function updateFinanceParameter(data: FmsFinanceParameterUpdateReqVO) {
  return requestClient.put<boolean>(
    '/fms/config/finance-parameter/update',
    data,
  );
}
