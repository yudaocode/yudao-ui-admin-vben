import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 检验结果分页 Request VO */
export interface MesQcIndicatorResultPageReqVO extends PageParam {
  qcId?: number; // 关联质检单ID
  qcType?: number; // 质检类型，参见 MesQcTypeEnum 枚举
  code?: string; // 样品编号
  itemId?: number; // 产品物料ID
}

/** 检验结果明细项 */
export interface MesQcIndicatorResultItemSaveReqVO {
  id?: number; // 编号（更新时传入已有明细的 ID）
  indicatorId?: number; // 检测指标ID
  value?: string; // 检测值（统一存为字符串）
  remark?: string; // 备注
}

/** MES 检验结果创建/更新 Request VO */
export interface MesQcIndicatorResultSaveReqVO {
  id?: number; // 编号
  code?: string; // 样品编号
  qcId: number; // 关联质检单ID
  qcType: number; // 质检类型，参见 MesQcTypeEnum 枚举
  sn?: string; // 物资SN
  remark?: string; // 备注
  items: MesQcIndicatorResultItemSaveReqVO[]; // 检验结果明细列表
}

/** 检验结果明细项 */
export interface MesQcIndicatorResultItemRespVO {
  id: number; // 编号
  resultId?: number; // 关联检验结果ID
  indicatorId?: number; // 检测指标ID
  value?: string; // 检测值（统一存为字符串）
  remark?: string; // 备注
  indicatorName?: string; // 检测指标名称
  valueType?: number; // 质检值类型
  valueSpecification?: string; // 值属性
}

/** MES 检验结果 Response VO */
export interface MesQcIndicatorResultRespVO {
  id: number; // 编号
  code?: string; // 样品编号
  qcId: number; // 关联质检单ID
  qcType: number; // 质检类型
  itemId?: number; // 产品物料ID
  sn?: string; // 物资SN
  remark?: string; // 备注
  createTime: Date; // 创建时间
  items?: MesQcIndicatorResultItemRespVO[]; // 检验结果明细列表
}

/** MES 检验结果明细 */
export interface IndicatorResultDetail {
  id?: number; // 编号
  resultId?: number; // 关联检验结果 ID
  indicatorId?: number; // 检测指标 ID
  value?: string; // 检测值（统一存为字符串）
  valueNumber?: number; // UI 数值绑定（提交前转字符串）
  remark?: string; // 备注
  // 关联查询字段（来自 indicator）
  indicatorName?: string; // 检测指标名称
  valueType?: number; // 质检值类型
  valueSpecification?: string; // 值属性
}

/** 查询检验结果分页 */
export function getIndicatorResultPage(params: MesQcIndicatorResultPageReqVO) {
  return requestClient.get<PageResult<MesQcIndicatorResultRespVO>>(
    '/mes/qc/indicator-result/page',
    { params },
  );
}

/** 查询检验结果明细（含检测项模板）：编辑传 id，新增不传 */
export function getIndicatorResultDetail(
  qcId: number,
  qcType: number,
  id?: number,
) {
  return requestClient.get<MesQcIndicatorResultRespVO>(
    '/mes/qc/indicator-result/get-detail',
    { params: { id, qcId, qcType } },
  );
}

/** 新增检验结果 */
export function createIndicatorResult(data: MesQcIndicatorResultSaveReqVO) {
  return requestClient.post<number>('/mes/qc/indicator-result/create', data);
}

/** 修改检验结果 */
export function updateIndicatorResult(data: MesQcIndicatorResultSaveReqVO) {
  return requestClient.put<boolean>('/mes/qc/indicator-result/update', data);
}

/** 删除检验结果 */
export function deleteIndicatorResult(id: number) {
  return requestClient.delete<boolean>(
    `/mes/qc/indicator-result/delete?id=${id}`,
  );
}
