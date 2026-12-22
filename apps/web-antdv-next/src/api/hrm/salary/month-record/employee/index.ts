import type { PageParam, PageResult } from '@vben/request';

import type { HrmSalaryOptionValueVO } from '#/api/hrm/salary/config/option';

import { requestClient } from '#/api/request';

/** 员工月度工资记录 */
export interface HrmSalaryMonthEmployeeRecordRespVO {
  id?: number; // 编号
  monthRecordId?: number; // 工资表编号
  employeeId?: number; // 员工编号
  year?: number; // 年份
  month?: number; // 月份
  employeeName?: string; // 员工姓名
  jobNumber?: string; // 工号
  deptId?: number; // 部门编号
  deptName?: string; // 部门
  postName?: string; // 职位名称
  actualWorkDay?: number; // 计薪出勤天数
  needWorkDay?: number; // 应出勤天数
  expectedPaySalary?: number; // 应发工资
  taxableSalary?: number; // 应税工资
  personalTax?: number; // 个人所得税
  realPaySalary?: number; // 实发工资
  performanceCoefficient?: number; // 绩效系数
  optionValues?: HrmSalaryOptionValueVO[]; // 薪资项值列表
}

/** HRM 员工工资项修改 Request VO */
export interface HrmSalaryMonthEmployeeRecordUpdateReqVO {
  id?: number; // 员工月度工资记录编号
  optionValues?: HrmSalaryOptionValueVO[]; // 薪资项值列表
}

/** 绩效系数查询 */
export interface HrmSalaryPerformanceCoefficientReqVO {
  year: number; // 年份
  month: number; // 月份
  employeeIds?: number[]; // 员工编号列表
}

/** 员工月度工资列表查询 */
export interface HrmSalaryMonthEmployeeRecordListReqVO {
  monthRecordId: number; // 工资表编号
  employeeId?: number; // 员工编号
  employeeIds?: number[]; // 员工编号列表
  employeeName?: string; // 员工姓名
  jobNumber?: string; // 工号
  deptId?: number; // 部门编号
  employeeChangeType?: number; // 员工异动类型
  salarySlipSent?: boolean; // 工资条是否已发放
}

/** HRM 员工工资表分页 Request VO */
export interface HrmSalaryMonthEmployeeRecordPageReqVO extends PageParam {
  monthRecordId?: number; // 工资表编号
  employeeId?: number; // 员工编号
  employeeName?: string; // 员工姓名
  jobNumber?: string; // 工号
  deptId?: number; // 部门编号
  employeeChangeType?: number; // 员工异动类型
  employeeIds?: number[]; // 员工编号列表
  salarySlipSent?: boolean; // 工资条是否已发放
}

/** HRM 员工月度工资分页 Request VO */
export interface HrmSalaryEmployeeMonthRecordPageReqVO extends PageParam {
  employeeId?: number; // 员工编号
  monthRecordStatus?: number; // 月度工资表状态
}

/** 批量修改员工月度工资 */
export function updateSalaryMonthEmployeeRecordList(
  data: HrmSalaryMonthEmployeeRecordUpdateReqVO[],
) {
  return requestClient.put<boolean>(
    '/hrm/salary/month-employee-record/update-list',
    data,
  );
}

/** 查询员工月度工资分页 */
export function getSalaryMonthEmployeeRecordPage(
  params: HrmSalaryMonthEmployeeRecordPageReqVO,
) {
  return requestClient.get<PageResult<HrmSalaryMonthEmployeeRecordRespVO>>(
    '/hrm/salary/month-employee-record/page',
    { params },
  );
}

/** 获得指定员工的月度工资分页 */
export function getSalaryEmployeeMonthRecordPage(
  params: HrmSalaryEmployeeMonthRecordPageReqVO,
) {
  return requestClient.get<PageResult<HrmSalaryMonthEmployeeRecordRespVO>>(
    '/hrm/salary/month-employee-record/employee-page',
    { params },
  );
}

/** 查询员工月度工资列表 */
export function getSalaryMonthEmployeeRecordList(
  params: HrmSalaryMonthEmployeeRecordListReqVO,
) {
  return requestClient.get<HrmSalaryMonthEmployeeRecordRespVO[]>(
    '/hrm/salary/month-employee-record/list',
    { params },
  );
}

/** 获得月度工资员工变动数量 */
export function getSalaryMonthEmployeeChangeCount(
  params: HrmSalaryMonthEmployeeRecordPageReqVO,
) {
  return requestClient.get<Record<number, number>>(
    '/hrm/salary/month-employee-record/change-count',
    { params },
  );
}

/** 获得绩效系数列表 */
export function getSalaryPerformanceCoefficients(
  data: HrmSalaryPerformanceCoefficientReqVO,
) {
  return requestClient.post<Record<number, number>>(
    '/hrm/salary/month-employee-record/performance-coefficients',
    data,
  );
}
