import { requestClient } from '#/api/request';

/** HR 工作台员工概览 */
export interface HrmHrHomeStatisticsEmployeeSurvey {
  activeCount: number; // 在职员工数量
  entryThisMonthCount: number; // 本月入职员工数量
  pendingEntryThisMonthCount: number; // 本月待入职员工数量
  leaveThisMonthCount: number; // 本月离职员工数量
  pendingLeaveThisMonthCount: number; // 本月待离职员工数量
  regularThisMonthCount: number; // 本月转正员工数量
  transferThisMonthCount: number; // 本月调岗员工数量
}

/** HR 工作台招聘概览 */
export interface HrmHrHomeStatisticsRecruitSurvey {
  recruitingPostCount: number; // 招聘中职位数量
  candidateInProcessCount: number; // 流程中候选人数量
  pendingEntryCount: number; // 待入职候选人数量
  joinedCount: number; // 已入职候选人数量
}

/** HR 工作台部门薪资占比 */
export interface HrmHrHomeStatisticsSalaryDept {
  deptId: number; // 部门编号
  deptName: string; // 部门名称
  proportion: number; // 薪资占比
  totalSalary: number; // 实发工资
}

/** HR 工作台薪资概览 */
export interface HrmHrHomeStatisticsSalarySurvey {
  monthRecordId?: number; // 月度工资表编号
  employeeCount: number; // 计薪员工数量
  realPaySalary: number; // 实发工资合计
  deptProportions: HrmHrHomeStatisticsSalaryDept[]; // 部门薪资占比
}

/** HR 工作台待办概览 */
export interface HrmHrHomeStatisticsTodoSurvey {
  toEntryCount: number; // 待入职数量
  toLeaveCount: number; // 待离职数量
  toExpireContractCount: number; // 合同待到期数量
  toRegularCount: number; // 待转正数量
  toSalaryComputeCount: number; // 待核算工资表数量
  toBirthdayCount: number; // 本月生日员工数量
}

/** HR 工作台统计响应 */
export interface HrmHrHomeStatisticsRespVO {
  employeeSurvey: HrmHrHomeStatisticsEmployeeSurvey; // 员工概览
  recruitSurvey: HrmHrHomeStatisticsRecruitSurvey; // 招聘概览
  salarySurvey: HrmHrHomeStatisticsSalarySurvey; // 薪资概览
  todoSurvey: HrmHrHomeStatisticsTodoSurvey; // 待办概览
}

/** 团队工作台统计分析项 */
export interface HrmTeamHomeStatisticsAnalysisItem {
  type: null | number; // 分类类型，null 表示未填写
  count: number; // 数量
}

/** 团队工作台我的团队 */
export interface HrmTeamHomeStatisticsTeamOverview {
  employeeCount: number; // 团队人数
  entryThisMonthCount: number; // 本月入职人数
  leaveThisMonthCount: number; // 本月离职人数
  regularThisMonthCount: number; // 本月转正人数
}

/** 团队工作台团队概况 */
export interface HrmTeamHomeStatisticsTeamSurvey {
  statusAnalysis: HrmTeamHomeStatisticsAnalysisItem[]; // 员工状态占比
  sexAnalysis: HrmTeamHomeStatisticsAnalysisItem[]; // 男女性别占比
  ageAnalysis: HrmTeamHomeStatisticsAnalysisItem[]; // 成员年龄占比
  companyAgeAnalysis: HrmTeamHomeStatisticsAnalysisItem[]; // 成员司龄占比
}

/** 团队工作台统计响应 */
export interface HrmTeamHomeStatisticsRespVO {
  leaderEmployeeId?: number; // 当前登录员工编号
  teamOverview: HrmTeamHomeStatisticsTeamOverview; // 我的团队
  teamSurvey: HrmTeamHomeStatisticsTeamSurvey; // 团队概况
}

/** 首页日历事项 */
export interface HrmHomeCalendarItemRespVO {
  personalNoteId?: number; // 员工个人备忘编号
  type: number; // 事项类型
  typeName: string; // 事项类型名称
  content: string; // 事项内容
  typeId?: number; // 关联业务编号
  date: string; // 事项日期
  eventTime?: Date; // 事项时间
}

/** 获得 HR 工作台统计汇总 */
export function getHrHomeStatisticsSummary() {
  return requestClient.get<HrmHrHomeStatisticsRespVO>(
    '/hrm/home/hr-statistics-summary',
  );
}

/** 获得 HR 工作台日历 */
export function getHrHomeCalendar(params: {
  endDate: string;
  startDate: string;
}) {
  return requestClient.get<HrmHomeCalendarItemRespVO[]>(
    '/hrm/home/hr-calendar',
    { params },
  );
}

/** 获得团队工作台统计汇总 */
export function getTeamHomeStatisticsSummary() {
  return requestClient.get<HrmTeamHomeStatisticsRespVO>(
    '/hrm/home/team-statistics-summary',
  );
}

/** 获得团队工作台日历 */
export function getTeamHomeCalendar(params: {
  endDate: string;
  startDate: string;
}) {
  return requestClient.get<HrmHomeCalendarItemRespVO[]>(
    '/hrm/home/team-calendar',
    { params },
  );
}
