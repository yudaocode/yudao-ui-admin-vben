import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 工具类型分页 Request VO */
export interface MesTmToolTypePageReqVO extends PageParam {
  code?: string; // 类型编码
  name?: string; // 类型名称
  maintenType?: number; // 保养维护类型
}

/** MES 工具类型新增/修改 Request VO */
export interface MesTmToolTypeSaveReqVO {
  id?: number; // 编号
  code: string; // 类型编码
  name: string; // 类型名称
  codeFlag: boolean; // 是否编码管理
  maintenType?: number; // 保养维护类型
  maintenPeriod?: number; // 保养周期
  remark?: string; // 备注
}

/** MES 工具类型 Response VO */
export interface MesTmToolTypeRespVO {
  id: number; // 编号
  code: string; // 类型编码
  name: string; // 类型名称
  codeFlag: boolean; // 是否编码管理
  maintenType?: number; // 保养维护类型
  maintenPeriod?: number; // 保养周期
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询工具类型分页 */
export function getToolTypePage(params: MesTmToolTypePageReqVO) {
  return requestClient.get<PageResult<MesTmToolTypeRespVO>>(
    '/mes/tm/tool-type/page',
    { params },
  );
}

/** 查询工具类型精简列表 */
export function getSimpleToolTypeList() {
  return requestClient.get<MesTmToolTypeRespVO[]>(
    '/mes/tm/tool-type/simple-list',
  );
}

/** 查询工具类型 */
export function getToolType(id: number) {
  return requestClient.get<MesTmToolTypeRespVO>(
    `/mes/tm/tool-type/get?id=${id}`,
  );
}

/** 新增工具类型 */
export function createToolType(data: MesTmToolTypeSaveReqVO) {
  return requestClient.post<number>('/mes/tm/tool-type/create', data);
}

/** 更新工具类型 */
export function updateToolType(data: MesTmToolTypeSaveReqVO) {
  return requestClient.put<boolean>('/mes/tm/tool-type/update', data);
}

/** 删除工具类型 */
export function deleteToolType(id: number) {
  return requestClient.delete<boolean>(`/mes/tm/tool-type/delete?id=${id}`);
}

/** 导出工具类型 Excel */
export function exportToolType(params: MesTmToolTypePageReqVO) {
  return requestClient.download('/mes/tm/tool-type/export-excel', { params });
}
