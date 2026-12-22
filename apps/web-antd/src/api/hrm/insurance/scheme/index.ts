import { requestClient } from '#/api/request';

/** 社保项目 */
export interface HrmInsuranceSchemeProjectRespVO {
  id?: number; // 编号
  schemeId?: number; // 社保方案编号
  type?: number; // 项目类型
  name?: string; // 项目名称
  baseAmount?: number; // 缴纳基数
  corporateRate?: number; // 公司缴纳比例
  personalRate?: number; // 个人缴纳比例
  corporateAmount?: number; // 公司缴纳金额
  personalAmount?: number; // 个人缴纳金额
  createTime?: Date; // 创建时间
}

/** 社保方案 */
export interface HrmInsuranceSchemeRespVO {
  id?: number; // 社保方案编号
  name?: string; // 方案名称
  areaId?: number; // 参保地区编号
  areaName?: string; // 参保地区
  householdType?: string; // 户籍类型
  type?: number; // 方案类型
  projectList?: HrmInsuranceSchemeProjectRespVO[]; // 全部社保项目
  socialSecurityProjectList?: HrmInsuranceSchemeProjectRespVO[]; // 社保项目
  providentFundProjectList?: HrmInsuranceSchemeProjectRespVO[]; // 公积金项目
  personalInsuranceAmount?: number; // 个人社保金额
  corporateInsuranceAmount?: number; // 公司社保金额
  personalProvidentFundAmount?: number; // 个人公积金金额
  corporateProvidentFundAmount?: number; // 公司公积金金额
  useCount?: number; // 使用人数
  monthRecordCount?: number; // 历史月记录数
  createTime?: Date; // 创建时间
}

/** HRM 社保方案项目保存 Request VO */
export interface HrmInsuranceSchemeProjectSaveReqVO {
  id?: number; // 社保方案项目编号
  type?: number; // 项目类型
  name?: string; // 项目名称
  baseAmount?: number; // 缴纳基数
  corporateRate?: number; // 公司缴纳比例
  personalRate?: number; // 个人缴纳比例
  corporateAmount?: number; // 公司缴纳金额
  personalAmount?: number; // 个人缴纳金额
}

/** HRM 社保方案保存 Request VO */
export interface HrmInsuranceSchemeSaveReqVO {
  id?: number; // 社保方案编号
  name?: string; // 方案名称
  areaId?: number; // 参保地区编号
  householdType?: string; // 户籍类型
  type?: number; // 方案类型
  projectList?: HrmInsuranceSchemeProjectSaveReqVO[]; // 社保项目列表
}

/** 查询社保方案精简列表 */
export function getSimpleInsuranceSchemeList() {
  return requestClient.get<HrmInsuranceSchemeRespVO[]>(
    '/hrm/insurance/scheme/simple-list',
  );
}

/** 查询社保方案 */
export function getInsuranceScheme(id: number) {
  return requestClient.get<HrmInsuranceSchemeRespVO>(
    '/hrm/insurance/scheme/get',
    { params: { id } },
  );
}

/** 查询社保方案列表 */
export function getInsuranceSchemeList() {
  return requestClient.get<HrmInsuranceSchemeRespVO[]>(
    '/hrm/insurance/scheme/list',
  );
}

/** 新增社保方案 */
export function createInsuranceScheme(data: HrmInsuranceSchemeSaveReqVO) {
  return requestClient.post<number>('/hrm/insurance/scheme/create', data);
}

/** 更新社保方案 */
export function updateInsuranceScheme(data: HrmInsuranceSchemeSaveReqVO) {
  return requestClient.put<boolean>('/hrm/insurance/scheme/update', data);
}

/** 删除社保方案 */
export function deleteInsuranceScheme(id: number) {
  return requestClient.delete<boolean>('/hrm/insurance/scheme/delete', {
    params: { id },
  });
}
