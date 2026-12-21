import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 安灯呼叫配置分页 Request VO */
export interface MesProAndonConfigPageReqVO extends PageParam {
  reason?: string; // 呼叫原因
  level?: number; // 级别
}

/** MES 安灯呼叫配置新增/修改 Request VO */
export interface MesProAndonConfigSaveReqVO {
  id?: number; // 编号
  reason: string; // 呼叫原因
  level: number; // 级别
  handlerRoleId?: number; // 处置人角色编号
  handlerUserId?: number; // 处置人编号
  remark?: string; // 备注
}

/** MES 安灯呼叫配置 Response VO */
export interface MesProAndonConfigRespVO {
  id: number; // 编号
  reason?: string; // 呼叫原因
  level?: number; // 级别
  handlerRoleId?: number; // 处置人角色编号
  handlerRoleName?: string; // 处置人角色名称
  handlerUserId?: number; // 处置人编号
  handlerUserNickname?: string; // 处置人昵称
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询安灯呼叫配置分页 */
export function getAndonConfigPage(params: MesProAndonConfigPageReqVO) {
  return requestClient.get<PageResult<MesProAndonConfigRespVO>>(
    '/mes/pro/andon-config/page',
    { params },
  );
}

/** 查询安灯呼叫配置列表 */
export function getAndonConfigList() {
  return requestClient.get<MesProAndonConfigRespVO[]>(
    '/mes/pro/andon-config/list',
  );
}

/** 查询安灯呼叫配置 */
export function getAndonConfig(id: number) {
  return requestClient.get<MesProAndonConfigRespVO | null>(
    `/mes/pro/andon-config/get?id=${id}`,
  );
}

/** 新增安灯呼叫配置 */
export function createAndonConfig(data: MesProAndonConfigSaveReqVO) {
  return requestClient.post<number>('/mes/pro/andon-config/create', data);
}

/** 更新安灯呼叫配置 */
export function updateAndonConfig(data: MesProAndonConfigSaveReqVO) {
  return requestClient.put<boolean>('/mes/pro/andon-config/update', data);
}

/** 删除安灯呼叫配置 */
export function deleteAndonConfig(id: number) {
  return requestClient.delete<boolean>(`/mes/pro/andon-config/delete?id=${id}`);
}
