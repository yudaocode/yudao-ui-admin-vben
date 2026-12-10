import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 出货检验单分页 Request VO */
export interface MesQcOqcPageReqVO extends PageParam {
  code?: string; // 检验单编号
  clientId?: number; // 客户 ID
  batchCode?: string; // 批次号
  itemId?: number; // 产品物料 ID
  checkResult?: number; // 检测结果
}

/** MES 出货检验单新增/修改 Request VO */
export interface MesQcOqcSaveReqVO {
  id?: number; // 编号
  code: string; // 检验单编号
  name: string; // 检验单名称
  sourceDocType?: number; // 来源单据类型
  sourceDocId?: number; // 来源单据 ID
  sourceLineId?: number; // 来源单据行 ID
  clientId: number; // 客户 ID
  batchCode?: string; // 批次号
  itemId: number; // 产品物料 ID
  outQuantity: number; // 本次出货数量
  checkQuantity: number; // 本次检测数量
  qualifiedQuantity: number; // 合格品数量
  unqualifiedQuantity: number; // 不合格品数量
  checkResult?: number; // 检测结果
  outDate: number; // 出货日期
  inspectDate: number; // 检测日期
  inspectorUserId: number; // 检测人员用户 ID
  remark?: string; // 备注
}

/** MES 出货检验单 Response VO */
export interface MesQcOqcRespVO {
  id: number; // 编号
  code: string; // 检验单编号
  name: string; // 检验单名称
  templateId: number; // 检验模板 ID
  sourceDocType?: number; // 来源单据类型
  sourceDocId?: number; // 来源单据 ID
  sourceLineId?: number; // 来源单据行 ID
  sourceDocCode?: string; // 来源单据编号
  clientId: number; // 客户 ID
  clientNickname?: string; // 客户简称
  batchCode?: string; // 批次号
  itemId: number; // 产品物料 ID
  itemCode?: string; // 产品物料编码
  itemName?: string; // 产品物料名称
  itemSpecification?: string; // 规格型号
  unitName?: string; // 单位名称
  minCheckQuantity?: number; // 最低检测数
  maxUnqualifiedQuantity?: number; // 最大不合格数
  outQuantity: number; // 本次出货数量
  checkQuantity?: number; // 本次检测数量
  qualifiedQuantity?: number; // 合格品数量
  unqualifiedQuantity?: number; // 不合格品数量
  criticalRate?: number; // 致命缺陷率（%）
  majorRate?: number; // 严重缺陷率（%）
  minorRate?: number; // 轻微缺陷率（%）
  criticalQuantity?: number; // 致命缺陷数量
  majorQuantity?: number; // 严重缺陷数量
  minorQuantity?: number; // 轻微缺陷数量
  checkResult?: number; // 检测结果
  outDate?: number; // 出货日期
  inspectDate?: number; // 检测日期
  inspectorUserId?: number; // 检测人员用户 ID
  inspectorNickname?: string; // 检测人员昵称
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询出货检验单分页 */
export function getOqcPage(params: MesQcOqcPageReqVO) {
  return requestClient.get<PageResult<MesQcOqcRespVO>>('/mes/qc/oqc/page', {
    params,
  });
}

/** 查询出货检验单 */
export function getOqc(id: number) {
  return requestClient.get<MesQcOqcRespVO>(`/mes/qc/oqc/get?id=${id}`);
}

/** 新增出货检验单 */
export function createOqc(data: MesQcOqcSaveReqVO) {
  return requestClient.post<number>('/mes/qc/oqc/create', data);
}

/** 更新出货检验单 */
export function updateOqc(data: MesQcOqcSaveReqVO) {
  return requestClient.put<boolean>('/mes/qc/oqc/update', data);
}

/** 完成出货检验单 */
export function finishOqc(id: number) {
  return requestClient.put<boolean>(`/mes/qc/oqc/finish?id=${id}`);
}

/** 删除出货检验单 */
export function deleteOqc(id: number) {
  return requestClient.delete<boolean>(`/mes/qc/oqc/delete?id=${id}`);
}

/** 导出出货检验单 Excel */
export function exportOqc(params: MesQcOqcPageReqVO) {
  return requestClient.download('/mes/qc/oqc/export-excel', { params });
}
