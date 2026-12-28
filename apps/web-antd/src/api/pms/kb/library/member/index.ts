import { requestClient } from '#/api/request';

/** 知识库成员 Response VO */
export interface PmsKnowledgeLibraryMemberRespVO {
  id: number; // 成员编号
  userId?: number; // 用户编号
  nickname?: string; // 用户姓名
  avatar?: string; // 用户头像
  deptId?: number; // 部门编号
  deptName?: string; // 部门名称
  parentDeptId?: number; // 父部门编号
  parentDeptName?: string; // 父部门名称
  level: number; // 成员等级，参见 PmsKnowledgeLibraryMemberLevelEnum 枚举
}

/** 知识库成员更新项 Request VO */
export interface PmsKnowledgeLibraryUpdateMemberListMemberReqVO {
  userId?: number; // 用户编号
  deptId?: number; // 部门编号
  level: number; // 成员等级，参见 PmsKnowledgeLibraryMemberLevelEnum 枚举
}

/** 更新知识库成员列表 Request VO */
export interface PmsKnowledgeLibraryUpdateMemberListReqVO {
  libraryId: number; // 知识库编号
  members: PmsKnowledgeLibraryUpdateMemberListMemberReqVO[]; // 成员列表
}

/** 查询知识库成员列表 */
export function getKnowledgeLibraryMemberList(libraryId: number) {
  return requestClient.get<PmsKnowledgeLibraryMemberRespVO[]>(
    '/pms/kb/library-member/list',
    { params: { libraryId } },
  );
}

/** 更新知识库成员列表 */
export function updateKnowledgeLibraryMemberList(
  data: PmsKnowledgeLibraryUpdateMemberListReqVO,
) {
  return requestClient.put<boolean>('/pms/kb/library-member/update-list', data);
}

/** 退出知识库 */
export function exitKnowledgeLibrary(libraryId: number) {
  return requestClient.delete<boolean>('/pms/kb/library-member/exit', {
    params: { libraryId },
  });
}
