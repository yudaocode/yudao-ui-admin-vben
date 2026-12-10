import { requestClient } from '#/api/request';

/** 项目分组新增/修改 Request VO */
export interface PmsProjectGroupSaveReqVO {
  id?: number; // 项目分组编号
  name: string; // 分组名称
}

/** 项目分组排序项 Request VO */
export interface PmsProjectGroupSortItemReqVO {
  id: number; // 项目分组编号
  sort: number; // 显示顺序
}

/** 项目分组排序 Request VO */
export interface PmsProjectGroupSortReqVO {
  items: PmsProjectGroupSortItemReqVO[]; // 项目分组排序项
}

/** 项目移动分组 Request VO */
export interface PmsProjectGroupMoveReqVO {
  projectId: number; // 项目编号
  groupId?: number; // 目标项目分组编号；不传表示移动到未分组
}

/** 项目分组 Response VO */
export interface PmsProjectGroupRespVO {
  id: number; // 项目分组编号
  name: string; // 分组名称
  sort: number; // 显示顺序
  type: number; // 分组类型，参见 PmsProjectGroupTypeEnum 枚举
  createTime?: number; // 创建时间
  projectCount: number; // 项目数量
}

/** 查询项目分组列表 */
export function getProjectGroupList() {
  return requestClient.get<PmsProjectGroupRespVO[]>(
    '/pms/pm/project-group/list',
  );
}

/** 新增项目分组 */
export function createProjectGroup(data: PmsProjectGroupSaveReqVO) {
  return requestClient.post<number>('/pms/pm/project-group/create', data);
}

/** 更新项目分组 */
export function updateProjectGroup(data: PmsProjectGroupSaveReqVO) {
  return requestClient.put<boolean>('/pms/pm/project-group/update', data);
}

/** 更新项目分组排序 */
export function updateProjectGroupSort(items: PmsProjectGroupSortItemReqVO[]) {
  return requestClient.put<boolean>('/pms/pm/project-group/update-sort', {
    items,
  });
}

/** 删除项目分组 */
export function deleteProjectGroup(id: number) {
  return requestClient.delete<boolean>('/pms/pm/project-group/delete', {
    params: { id },
  });
}

/** 移动项目到个人分组 */
export function moveProjectToGroup(data: PmsProjectGroupMoveReqVO) {
  return requestClient.put<boolean>('/pms/pm/project-group/move-project', data);
}
