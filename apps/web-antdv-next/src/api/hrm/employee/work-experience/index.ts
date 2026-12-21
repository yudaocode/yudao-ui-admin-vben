import { requestClient } from '#/api/request';

/** 员工工作经历 */
export interface HrmEmployeeWorkExperienceRespVO {
  id?: number; // 工作经历编号
  employeeId?: number; // 员工编号
  workUnit?: string; // 工作单位
  postName?: string; // 职务
  startTime?: Date; // 工作开始日期
  endTime?: Date; // 工作结束日期
  reason?: string; // 离职原因
  witnessName?: string; // 证明人
  witnessPhone?: string; // 证明人手机号
  remark?: string; // 工作备注
  sort?: number; // 排序
  createTime?: Date; // 创建时间
}

/** HRM 员工工作经历保存 Request VO */
export interface HrmEmployeeWorkExperienceSaveReqVO {
  id?: number; // 工作经历编号
  employeeId?: number; // 员工编号
  workUnit?: string; // 工作单位
  postName?: string; // 职务
  startTime?: Date; // 工作开始日期
  endTime?: Date; // 工作结束日期
  reason?: string; // 离职原因
  witnessName?: string; // 证明人
  witnessPhone?: string; // 证明人手机号
  remark?: string; // 工作备注
  sort?: number; // 排序
}

/** 查询员工工作经历列表 */
export function getEmployeeWorkExperienceList(employeeId: number) {
  return requestClient.get<HrmEmployeeWorkExperienceRespVO[]>(
    '/hrm/employee/work-experience/list',
    { params: { employeeId } },
  );
}

/** 新增员工工作经历 */
export function createEmployeeWorkExperience(
  data: HrmEmployeeWorkExperienceSaveReqVO,
) {
  return requestClient.post<number>(
    '/hrm/employee/work-experience/create',
    data,
  );
}

/** 更新员工工作经历 */
export function updateEmployeeWorkExperience(
  data: HrmEmployeeWorkExperienceSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/hrm/employee/work-experience/update',
    data,
  );
}

/** 删除员工工作经历 */
export function deleteEmployeeWorkExperience(id: number) {
  return requestClient.delete<boolean>('/hrm/employee/work-experience/delete', {
    params: { id },
  });
}
