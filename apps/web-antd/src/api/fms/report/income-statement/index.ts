import type {
  FmsReportFormulaUpdateReqVO,
  FmsReportItemRespVO,
  FmsReportListReqVO,
} from '#/api/fms/report';

import { requestClient } from '#/api/request';

/** FMS 未纳入报表公式的科目 Response VO */
export interface FmsIncomeStatementCheckUnmappedSubjectRespVO {
  id: number; // 科目编号
  code: string; // 科目编码
  name: string; // 科目名称
}

/** FMS 利润表检查 Response VO */
export interface FmsIncomeStatementCheckRespVO {
  balanced?: boolean; // 净利润与未分配利润变动是否一致
  differenceAmount?: number; // 利润表与资产负债表勾稽差额
  unmappedSubjects: FmsIncomeStatementCheckUnmappedSubjectRespVO[]; // 未纳入报表公式的科目
}

/** 查询利润表 */
export function getIncomeStatement(params: FmsReportListReqVO) {
  return requestClient.get<FmsReportItemRespVO[]>(
    '/fms/report/income-statement/get',
    { params },
  );
}

/** 导出利润表 Excel */
export function exportIncomeStatement(params: FmsReportListReqVO) {
  return requestClient.download('/fms/report/income-statement/export-excel', {
    params,
  });
}

/** 修改利润表公式 */
export function updateIncomeStatementFormula(
  data: FmsReportFormulaUpdateReqVO,
) {
  return requestClient.put<boolean>(
    '/fms/report/income-statement/update',
    data,
  );
}

/** 检查利润表 */
export function checkIncomeStatement(params: FmsReportListReqVO) {
  return requestClient.get<FmsIncomeStatementCheckRespVO>(
    '/fms/report/income-statement/check',
    { params },
  );
}
