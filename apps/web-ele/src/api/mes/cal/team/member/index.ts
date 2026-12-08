import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 班组成员分页 Request VO */
export interface MesCalTeamMemberPageReqVO extends PageParam {
  teamId?: number; // 班组编号
}

/** MES 班组成员新增 Request VO */
export interface MesCalTeamMemberSaveReqVO {
  id?: number; // 班组成员编号
  teamId: number; // 班组编号
  userId: number; // 用户编号
  remark?: string; // 备注
}

/** MES 班组成员 Response VO */
export interface MesCalTeamMemberRespVO {
  id: number; // 班组成员编号
  teamId: number; // 班组编号
  userId: number; // 用户编号
  nickname?: string; // 用户昵称
  telephone?: string; // 电话
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 创建班组成员 */
export function createTeamMember(data: MesCalTeamMemberSaveReqVO) {
  return requestClient.post<number>('/mes/cal/team-member/create', data);
}

/** 删除班组成员 */
export function deleteTeamMember(id: number) {
  return requestClient.delete<boolean>(`/mes/cal/team-member/delete?id=${id}`);
}

/** 查询班组成员分页 */
export function getTeamMemberPage(params: MesCalTeamMemberPageReqVO) {
  return requestClient.get<PageResult<MesCalTeamMemberRespVO>>(
    '/mes/cal/team-member/page',
    { params },
  );
}

/** 查询指定班组的成员列表 */
export function getTeamMemberListByTeam(teamId: number) {
  return requestClient.get<MesCalTeamMemberRespVO[]>(
    '/mes/cal/team-member/list-by-team',
    { params: { teamId } },
  );
}

/** 查询多个班组的成员列表 */
export function getTeamMemberListByTeamIds(teamIds: number[]) {
  return requestClient.get<MesCalTeamMemberRespVO[]>(
    '/mes/cal/team-member/list-by-team',
    {
      params: { teamIds: teamIds.join(',') },
    },
  );
}
