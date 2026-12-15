import { requestClient } from '#/api/request';

/** 员工教育经历 */
export interface HrmEmployeeEducationExperienceRespVO {
  id?: number; // 教育经历编号
  employeeId?: number; // 员工编号
  education?: number; // 学历
  graduateSchool?: string; // 毕业院校
  major?: string; // 专业
  admissionTime?: Date; // 入学日期
  graduationTime?: Date; // 毕业日期
  teachingMethods?: number; // 教学方式
  firstDegree?: boolean; // 是否第一学历
  sort?: number; // 排序
  createTime?: Date; // 创建时间
}

/** HRM 员工教育经历保存 Request VO */
export interface HrmEmployeeEducationExperienceSaveReqVO {
  id?: number; // 教育经历编号
  employeeId?: number; // 员工编号
  education?: number; // 学历
  graduateSchool?: string; // 毕业院校
  major?: string; // 专业
  admissionTime?: Date; // 入学日期
  graduationTime?: Date; // 毕业日期
  teachingMethods?: number; // 教学方式
  firstDegree?: boolean; // 是否第一学历
  sort?: number; // 排序
}

/** 查询员工教育经历列表 */
export function getEmployeeEducationExperienceList(employeeId: number) {
  return requestClient.get<HrmEmployeeEducationExperienceRespVO[]>(
    '/hrm/employee/education-experience/list',
    { params: { employeeId } },
  );
}

/** 新增员工教育经历 */
export function createEmployeeEducationExperience(
  data: HrmEmployeeEducationExperienceSaveReqVO,
) {
  return requestClient.post<number>(
    '/hrm/employee/education-experience/create',
    data,
  );
}

/** 修改员工教育经历 */
export function updateEmployeeEducationExperience(
  data: HrmEmployeeEducationExperienceSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/hrm/employee/education-experience/update',
    data,
  );
}

/** 删除员工教育经历 */
export function deleteEmployeeEducationExperience(id: number) {
  return requestClient.delete<boolean>(
    '/hrm/employee/education-experience/delete',
    { params: { id } },
  );
}
