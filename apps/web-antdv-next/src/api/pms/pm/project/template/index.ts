import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 项目模板分页 Request VO */
export interface PmsProjectTemplatePageReqVO extends PageParam {
  name?: string; // 模板名称，模糊匹配
  projectType?: number; // 项目类型，参见 PmsProjectTypeEnum 枚举
  status?: number; // 模板状态，参见 CommonStatusEnum 枚举
}

/** 项目模板工作项状态模板 Request VO */
export interface PmsProjectTemplateSaveStatusTemplateReqVO {
  code: string; // 模板内稳定编码
  name: string; // 状态名称
  workItemType: number; // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  statusType: number; // 语义状态，参见 PmsWorkItemStatusTypeEnum 枚举
  defaultStatus: boolean; // 是否为初始状态
  sort: number; // 显示顺序
  boardCode: string; // 所属看板列编码
}

/** 项目模板看板列模板 Request VO */
export interface PmsProjectTemplateSaveBoardTemplateReqVO {
  code: string; // 模板内稳定编码
  name: string; // 看板列名称
  workItemType: number; // 工作项类型，参见 PmsWorkItemTypeEnum 枚举
  sort: number; // 显示顺序
  statusCodes: string[]; // 关联的状态编码列表
}

/** 项目模板新增/修改 Request VO */
export interface PmsProjectTemplateSaveReqVO {
  id?: number; // 模板编号
  name: string; // 模板名称
  description?: string; // 模板描述
  projectType: number; // 项目类型，参见 PmsProjectTypeEnum 枚举
  status: number; // 模板状态，参见 CommonStatusEnum 枚举
  sort: number; // 显示顺序
  itemTypes: number[]; // 启用的工作项类型列表，参见 PmsWorkItemTypeEnum 枚举
  statuses: PmsProjectTemplateSaveStatusTemplateReqVO[]; // 工作项状态模板列表
  boards: PmsProjectTemplateSaveBoardTemplateReqVO[]; // 看板列模板列表
}

/** 项目模板 Response VO */
export interface PmsProjectTemplateRespVO {
  id: number; // 模板编号
  name: string; // 模板名称
  description?: string; // 模板描述
  projectType: number; // 项目类型，参见 PmsProjectTypeEnum 枚举
  status: number; // 模板状态，参见 CommonStatusEnum 枚举
  sort: number; // 显示顺序
  itemTypes: number[]; // 启用的工作项类型列表，参见 PmsWorkItemTypeEnum 枚举
  statuses: PmsProjectTemplateSaveStatusTemplateReqVO[]; // 工作项状态模板列表
  boards: PmsProjectTemplateSaveBoardTemplateReqVO[]; // 看板列模板列表
  createTime: number; // 创建时间
}

/** 查询项目模板分页 */
export function getProjectTemplatePage(params: PmsProjectTemplatePageReqVO) {
  return requestClient.get<PageResult<PmsProjectTemplateRespVO>>(
    '/pms/pm/project-template/page',
    { params },
  );
}

/** 查询项目模板 */
export function getProjectTemplate(id: number) {
  return requestClient.get<PmsProjectTemplateRespVO>(
    '/pms/pm/project-template/get',
    { params: { id } },
  );
}

/** 新增项目模板 */
export function createProjectTemplate(data: PmsProjectTemplateSaveReqVO) {
  return requestClient.post<number>('/pms/pm/project-template/create', data);
}

/** 更新项目模板 */
export function updateProjectTemplate(data: PmsProjectTemplateSaveReqVO) {
  return requestClient.put<boolean>('/pms/pm/project-template/update', data);
}

/** 删除项目模板 */
export function deleteProjectTemplate(id: number) {
  return requestClient.delete<boolean>('/pms/pm/project-template/delete', {
    params: { id },
  });
}
