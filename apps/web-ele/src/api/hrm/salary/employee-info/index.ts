import type { PageParam, PageResult } from '@vben/request';

import type { HrmEmployeeStatusCountRespVO } from '#/api/hrm/employee';
import type { HrmSalaryOptionValueVO } from '#/api/hrm/salary/config/option';

import { requestClient } from '#/api/request';

/** 员工薪资档案 */
export interface HrmSalaryEmployeeInfoRespVO {
  id?: number; // 员工薪资编号
  employeeId?: number; // 员工编号
  employeeName?: string; // 员工姓名
  jobNumber?: string; // 工号
  mobile?: string; // 手机号
  deptId?: number; // 部门编号
  deptName?: string; // 部门名称
  postName?: string; // 岗位名称
  entryStatus?: number; // 入职状态
  status?: number; // 员工状态
  entryTime?: Date; // 入职时间
  regularTime?: Date; // 转正时间
  changeReason?: number; // 调整原因
  effectTime?: Date; // 生效日期
  changeType?: number; // 薪资状态
  probationSalary?: number; // 试用期工资
  regularSalary?: number; // 正式工资
  remark?: string; // 备注
  salaryOptions?: HrmSalaryOptionValueVO[]; // 薪资项列表
  probationSalaryOptions?: HrmSalaryOptionValueVO[]; // 试用期薪资项列表
  createTime?: Date; // 创建时间
}

/** 员工薪资信息修改 Request */
export interface HrmSalaryEmployeeInfoUpdateReqVO {
  id?: number; // 定薪/调薪记录编号；编辑待生效或已取消记录时传入
  employeeId?: number; // 员工编号
  recordType?: number; // 记录类型，参见 HrmSalaryChangeRecordTypeEnum 枚举
  changeReason?: number; // 调整原因，参见 HrmSalaryChangeReasonEnum 枚举
  effectTime?: Date | number; // 生效日期
  remark?: string; // 备注
  salaryOptions?: HrmSalaryOptionValueVO[]; // 薪资项列表
  probationSalaryOptions?: HrmSalaryOptionValueVO[]; // 试用期薪资项列表
}

/** 员工薪资信息批量更新 Request */
export interface HrmSalaryEmployeeInfoUpdateListReqVO {
  employeeIds: number[]; // 员工编号列表
  deptIds: number[]; // 部门编号列表
  type: number; // 调薪方式，参见 HrmSalaryBatchAdjustTypeEnum 枚举
  changeReason?: number; // 调整原因，参见 HrmSalaryChangeReasonEnum 枚举
  effectTime?: Date | number; // 生效日期
  remark?: string; // 备注
  salaryOptions: HrmSalaryOptionValueVO[]; // 薪资项列表
}

/** 员工薪资信息批量更新响应 */
export interface HrmSalaryEmployeeInfoUpdateListRespVO {
  successEmployeeIds: number[]; // 成功员工编号列表
  failureEmployeeReasons: Record<number, string>; // 失败员工及原因
}

/** 员工薪资导入结果 */
export interface HrmSalaryEmployeeInfoImportRespVO {
  successJobNumbers: string[]; // 导入成功的工号数组
  failureJobNumbers: Record<string, string>; // 导入失败的工号及原因
}

/** HRM 员工薪资信息分页 Request VO */
export interface HrmSalaryEmployeeInfoPageReqVO extends PageParam {
  employeeId?: number; // 员工编号
  employeeIds?: number[]; // 员工编号列表
  changeType?: number; // 调整类型
  search?: string; // 员工姓名或工号
  deptId?: number; // 部门编号
  postName?: string; // 岗位名称
  status?: number; // 员工状态
  entryStatus?: number; // 入职状态
  statusCategory?: number; // 员工状态页签
}

/** 查询员工薪资信息分页 */
export function getSalaryEmployeeInfoPage(
  params: HrmSalaryEmployeeInfoPageReqVO,
) {
  return requestClient.get<PageResult<HrmSalaryEmployeeInfoRespVO>>(
    '/hrm/salary/employee-info/page',
    { params },
  );
}

/** 获得员工薪资信息状态数量 */
export function getSalaryEmployeeInfoStatusCount(
  params: HrmSalaryEmployeeInfoPageReqVO,
) {
  return requestClient.get<HrmEmployeeStatusCountRespVO[]>(
    '/hrm/salary/employee-info/status-count',
    { params },
  );
}

/** 查询员工薪资信息 */
export function getSalaryEmployeeInfo(employeeId: number) {
  return requestClient.get<HrmSalaryEmployeeInfoRespVO | null>(
    '/hrm/salary/employee-info/get',
    { params: { employeeId } },
  );
}

/** 获得最早调薪生效日期 */
export function getSalaryAdjustmentMinEffectDate() {
  return requestClient.get<string>(
    '/hrm/salary/employee-info/get-adjustment-min-effect-date',
  );
}

/** 更新员工薪资信息 */
export function updateSalaryEmployeeInfo(
  data: HrmSalaryEmployeeInfoUpdateReqVO,
) {
  return requestClient.put<number>('/hrm/salary/employee-info/update', data);
}

/** 批量更新员工薪资信息 */
export function updateSalaryEmployeeInfoList(
  data: HrmSalaryEmployeeInfoUpdateListReqVO,
) {
  return requestClient.put<HrmSalaryEmployeeInfoUpdateListRespVO>(
    '/hrm/salary/employee-info/update-list',
    data,
  );
}

/** 下载定薪导入模板 */
export function getFixSalaryImportTemplate() {
  return requestClient.download(
    '/hrm/salary/employee-info/get-fix-import-template',
  );
}

/** 下载调薪导入模板 */
export function getChangeSalaryImportTemplate() {
  return requestClient.download(
    '/hrm/salary/employee-info/get-change-import-template',
  );
}

/** 导入定薪/调薪 */
export function importSalaryEmployeeInfo(file: File, type: 'change' | 'fix') {
  return requestClient.upload<HrmSalaryEmployeeInfoImportRespVO>(
    `/hrm/salary/employee-info/import-${type}`,
    { file },
  );
}
