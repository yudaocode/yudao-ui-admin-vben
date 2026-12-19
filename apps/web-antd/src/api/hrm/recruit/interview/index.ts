import { requestClient } from '#/api/request';

/** 招聘面试 */
export interface HrmRecruitInterviewRespVO {
  id?: number; // 面试编号
  candidateId?: number; // 候选人编号
  type?: number; // 面试方式
  stageNumber?: number; // 面试轮次
  interviewEmployeeId?: number; // 主面试官员工编号
  interviewEmployeeName?: string; // 主面试官姓名
  otherInterviewEmployeeIds?: number[]; // 其他面试官员工编号数组
  otherInterviewEmployeeNames?: string[]; // 其他面试官姓名数组
  interviewTime?: Date | number; // 面试时间
  address?: string; // 面试地址
  remark?: string; // 备注
  result?: number; // 面试结果
  evaluate?: string; // 面试评价
  cancelReason?: string; // 取消原因
  createTime?: Date; // 创建时间
}

/** HRM 招聘面试新增/修改 Request VO */
export interface HrmRecruitInterviewSaveReqVO {
  id?: number; // 面试编号
  candidateId?: number; // 候选人编号
  type?: number; // 面试方式
  stageNumber?: number; // 面试轮次
  interviewEmployeeId?: number; // 主面试官员工编号
  otherInterviewEmployeeIds?: number[]; // 其他面试官员工编号数组
  interviewTime?: Date | number; // 面试时间
  address?: string; // 面试地址
  remark?: string; // 备注
}

/** 面试结果修改 */
export interface HrmRecruitInterviewResultReqVO {
  id: number; // 面试编号
  result: number; // 面试结果
  evaluate?: string; // 面试评价
  cancelReason?: string; // 取消原因
}

/** 查询招聘面试详情 */
export function getRecruitInterview(id: number) {
  return requestClient.get<HrmRecruitInterviewRespVO>(
    `/hrm/recruit/interview/get?id=${id}`,
  );
}

/** 查询候选人的招聘面试列表 */
export function getRecruitInterviewListByCandidate(candidateId: number) {
  return requestClient.get<HrmRecruitInterviewRespVO[]>(
    `/hrm/recruit/interview/list-by-candidate?candidateId=${candidateId}`,
  );
}

/** 新增招聘面试 */
export function createRecruitInterview(data: HrmRecruitInterviewSaveReqVO) {
  return requestClient.post<number>('/hrm/recruit/interview/create', data);
}

/** 修改招聘面试 */
export function updateRecruitInterview(data: HrmRecruitInterviewSaveReqVO) {
  return requestClient.put<boolean>('/hrm/recruit/interview/update', data);
}

/** 修改招聘面试结果 */
export function updateRecruitInterviewResult(
  data: HrmRecruitInterviewResultReqVO,
) {
  return requestClient.put<boolean>(
    '/hrm/recruit/interview/update-result',
    data,
  );
}

/** 删除招聘面试 */
export function deleteRecruitInterview(id: number) {
  return requestClient.delete<boolean>(
    `/hrm/recruit/interview/delete?id=${id}`,
  );
}
