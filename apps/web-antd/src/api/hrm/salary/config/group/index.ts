import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 薪资组 */
export interface HrmSalaryGroupRespVO {
  id?: number; // 薪资组编号
  name: string; // 薪资组名称
  salaryStandard?: number; // 月计薪标准
  changeRule?: string; // 转正、调薪月规则
  taxRuleId?: number; // 计税规则编号
  taxRuleName?: string; // 计税规则名称
  deptIds?: number[]; // 适用部门编号列表
  deptNames?: string[]; // 适用部门名称列表
  employeeIds?: number[]; // 适用员工编号列表
  employeeNames?: string[]; // 适用员工名称列表
  createTime?: Date; // 创建时间
}

/** HRM 薪资组保存 Request VO */
export interface HrmSalaryGroupSaveReqVO {
  id?: number; // 薪资组编号
  name: string; // 薪资组名称
  taxRuleId?: number; // 计税规则编号
  deptIds?: number[]; // 适用部门编号列表
  employeeIds?: number[]; // 适用员工编号列表
}

/** HRM 薪资组分页 Request VO */
export interface HrmSalaryGroupPageReqVO extends PageParam {
  name?: string; // 薪资组名称
  taxRuleId?: number; // 计税规则编号
}

/** 新增薪资组 */
export function createSalaryGroup(data: HrmSalaryGroupSaveReqVO) {
  return requestClient.post<number>('/hrm/salary/group/create', data);
}

/** 更新薪资组 */
export function updateSalaryGroup(data: HrmSalaryGroupSaveReqVO) {
  return requestClient.put<boolean>('/hrm/salary/group/update', data);
}

/** 删除薪资组 */
export function deleteSalaryGroup(id: number) {
  return requestClient.delete<boolean>('/hrm/salary/group/delete', {
    params: { id },
  });
}

/** 查询薪资组 */
export function getSalaryGroup(id: number) {
  return requestClient.get<HrmSalaryGroupRespVO>('/hrm/salary/group/get', {
    params: { id },
  });
}

/** 查询薪资组分页 */
export function getSalaryGroupPage(params: HrmSalaryGroupPageReqVO) {
  return requestClient.get<PageResult<HrmSalaryGroupRespVO>>(
    '/hrm/salary/group/page',
    { params },
  );
}

/** 查询薪资组精简列表 */
export function getSimpleSalaryGroupList() {
  return requestClient.get<HrmSalaryGroupRespVO[]>(
    '/hrm/salary/group/simple-list',
  );
}
