import { requestClient } from '#/api/request';

/** 知识库分组 Response VO */
export interface PmsKnowledgeGroupRespVO {
  id: number; // 知识库分组编号
  name: string; // 分组名称
  sort: number; // 显示顺序
  type: number; // 分组类型，参见 PmsKnowledgeGroupTypeEnum 枚举
  libraryCount: number; // 分组内知识库数量
  createTime: number; // 创建时间
}

/** 知识库分组新增/修改 Request VO */
export interface PmsKnowledgeGroupSaveReqVO {
  id?: number; // 知识库分组编号
  name: string; // 分组名称
}

/** 知识库分组排序项 Request VO */
export interface PmsKnowledgeGroupSortItemReqVO {
  id: number; // 知识库分组编号
  sort: number; // 显示顺序
}

/** 知识库分组排序 Request VO */
export interface PmsKnowledgeGroupSortReqVO {
  items: PmsKnowledgeGroupSortItemReqVO[]; // 知识库分组排序项
}

/** 知识库移动分组 Request VO */
export interface PmsKnowledgeLibraryMoveGroupReqVO {
  libraryId: number; // 知识库编号
  groupId?: number; // 目标分组编号；为空表示移出分组
}

/** 查询知识库分组列表 */
export function getKnowledgeGroupList() {
  return requestClient.get<PmsKnowledgeGroupRespVO[]>('/pms/kb/group/list');
}

/** 查询知识库分组 */
export function getKnowledgeGroup(id: number) {
  return requestClient.get<PmsKnowledgeGroupRespVO>('/pms/kb/group/get', {
    params: { id },
  });
}

/** 新增知识库分组 */
export function createKnowledgeGroup(data: PmsKnowledgeGroupSaveReqVO) {
  return requestClient.post<number>('/pms/kb/group/create', data);
}

/** 更新知识库分组 */
export function updateKnowledgeGroup(data: PmsKnowledgeGroupSaveReqVO) {
  return requestClient.put<boolean>('/pms/kb/group/update', data);
}

/** 更新知识库分组排序 */
export function updateKnowledgeGroupSort(
  items: PmsKnowledgeGroupSortItemReqVO[],
) {
  const data: PmsKnowledgeGroupSortReqVO = { items };
  return requestClient.put<boolean>('/pms/kb/group/update-sort', data);
}

/** 删除知识库分组 */
export function deleteKnowledgeGroup(id: number) {
  return requestClient.delete<boolean>('/pms/kb/group/delete', {
    params: { id },
  });
}

/** 移动知识库到个人分组 */
export function moveKnowledgeLibraryToGroup(
  libraryId: number,
  groupId?: number,
) {
  const data: PmsKnowledgeLibraryMoveGroupReqVO = { libraryId, groupId };
  return requestClient.put<boolean>('/pms/kb/group/move', data);
}
