import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 编码规则分页 Request VO */
export interface MesMdAutoCodeRulePageReqVO extends PageParam {
  code?: string; // 规则编码
  name?: string; // 规则名称
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** MES 编码规则新增/修改 Request VO */
export interface MesMdAutoCodeRuleSaveReqVO {
  id?: number; // 规则 ID
  code: string; // 规则编码
  name: string; // 规则名称
  description?: string; // 描述
  maxLength?: number; // 最大长度
  padded?: boolean; // 是否补齐
  paddedChar?: string; // 补齐字符
  paddedMethod?: number; // 补齐方式
  status: number; // 状态
  remark?: string; // 备注
}

/** MES 编码规则 Response VO */
export interface MesMdAutoCodeRuleRespVO {
  id: number; // 规则 ID
  code: string; // 规则编码
  name: string; // 规则名称
  description?: string; // 描述
  maxLength?: number; // 最大长度
  padded?: boolean; // 是否补齐
  paddedChar?: string; // 补齐字符
  paddedMethod?: number; // 补齐方式
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询编码规则分页 */
export function getAutoCodeRulePage(params: MesMdAutoCodeRulePageReqVO) {
  return requestClient.get<PageResult<MesMdAutoCodeRuleRespVO>>(
    '/mes/md/auto-code-rule/page',
    { params },
  );
}

/** 查询编码规则 */
export function getAutoCodeRule(id: number) {
  return requestClient.get<MesMdAutoCodeRuleRespVO>(
    `/mes/md/auto-code-rule/get?id=${id}`,
  );
}

/** 新增编码规则 */
export function createAutoCodeRule(data: MesMdAutoCodeRuleSaveReqVO) {
  return requestClient.post<number>('/mes/md/auto-code-rule/create', data);
}

/** 更新编码规则 */
export function updateAutoCodeRule(data: MesMdAutoCodeRuleSaveReqVO) {
  return requestClient.put<boolean>('/mes/md/auto-code-rule/update', data);
}

/** 删除编码规则 */
export function deleteAutoCodeRule(id: number) {
  return requestClient.delete<boolean>(
    `/mes/md/auto-code-rule/delete?id=${id}`,
  );
}

/** 导出编码规则 Excel */
export function exportAutoCodeRule(params: MesMdAutoCodeRulePageReqVO) {
  return requestClient.download('/mes/md/auto-code-rule/export-excel', {
    params,
  });
}
