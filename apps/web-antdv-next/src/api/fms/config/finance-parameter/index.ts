import { requestClient } from '#/api/request';

/** FMS 财务参数更新 Request VO */
export interface FmsFinanceParameterUpdateReqVO {
  accountSetId: number; // 账套编号
  standard: number; // 会计制度，参见 FmsAccountingStandardEnum 枚举
  level: number; // 科目层级
  subjectCodeRule: string; // 科目编码规则
  ledgerBalanceMode: number; // 账簿余额方向模式，参见 FmsLedgerBalanceModeEnum 枚举
  voucherReviewRequired: boolean; // 结账前是否要求凭证审核
}

/** FMS 财务参数 Response VO */
export interface FmsFinanceParameterRespVO {
  accountSetId: number; // 账套编号
  level: number; // 科目层级
  subjectCodeRule: string; // 科目编码规则
  ledgerBalanceMode: number; // 账簿余额方向模式，参见 FmsLedgerBalanceModeEnum 枚举
  voucherReviewRequired: boolean; // 结账前是否要求凭证审核
}

/** 查询财务参数 */
export function getFinanceParameter(accountSetId: number) {
  return requestClient.get<FmsFinanceParameterRespVO | null>(
    '/fms/config/finance-parameter/get',
    { params: { accountSetId } },
  );
}

/** 更新财务参数 */
export function updateFinanceParameter(data: FmsFinanceParameterUpdateReqVO) {
  return requestClient.put<boolean>(
    '/fms/config/finance-parameter/update',
    data,
  );
}
