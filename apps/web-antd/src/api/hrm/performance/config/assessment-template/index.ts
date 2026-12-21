import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** AssessmentQuota */
export interface HrmPerformanceAssessmentTemplateQuota {
  name?: string; // 指标名称
  illustrate?: string; // 指标说明
  standard?: string; // 评分标准
  weight?: number; // 指标权重
  scoreType?: number; // 评分类型，参见 HrmPerformanceQuotaScoreTypeEnum 枚举
  targetValue?: string; // 默认目标值
}

/** AssessmentDimension */
export interface HrmPerformanceAssessmentTemplateDimension {
  name?: string; // 维度名称
  quotaType?: number; // 指标类型
  weight?: number; // 指标权重
  remark?: string; // 备注
  allowEdit?: boolean; // 是否允许编辑
  quotas?: HrmPerformanceAssessmentTemplateQuota[]; // 指标列表
}

/** AssessmentConfig */
export interface HrmPerformanceAssessmentTemplateConfig {
  name: string; // 模板名称
  scoreCalculation: number; // 计分方式
  upperLimitType: number; // 分数上限类型
  upperLimitScore: number; // 分数上限
  dimensions?: HrmPerformanceAssessmentTemplateDimension[]; // 考核维度列表
}

/** 考核指标模板 */
export interface HrmPerformanceAssessmentTemplateRespVO extends HrmPerformanceAssessmentTemplateConfig {
  id?: number; // 模板编号
  illustrate?: string; // 模板说明
  dimensionCount?: number; // 维度数量
  quotaCount?: number; // 指标数量
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  creator?: string; // 创建人
  creatorName?: string; // 创建人名称
  createTime?: Date; // 创建时间
  updateTime?: Date; // 更新时间
}

/** HRM 绩效考核模板保存 Request VO */
export interface HrmPerformanceAssessmentTemplateSaveReqVO extends HrmPerformanceAssessmentTemplateConfig {
  id?: number; // 模板编号
  illustrate?: string; // 模板说明
}

/** HRM 绩效考核模板分页 Request VO */
export interface HrmPerformanceAssessmentTemplatePageReqVO extends PageParam {
  name?: string; // 模板名称，模糊匹配
}

/** 新增考核指标模板 */
export function createPerformanceAssessmentTemplate(
  data: HrmPerformanceAssessmentTemplateSaveReqVO,
) {
  return requestClient.post<number>(
    '/hrm/performance/assessment-template/create',
    data,
  );
}

/** 更新考核指标模板 */
export function updatePerformanceAssessmentTemplate(
  data: HrmPerformanceAssessmentTemplateSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/hrm/performance/assessment-template/update',
    data,
  );
}

/** 删除考核指标模板 */
export function deletePerformanceAssessmentTemplate(id: number) {
  return requestClient.delete<boolean>(
    `/hrm/performance/assessment-template/delete?id=${id}`,
  );
}

/** 批量删除考核指标模板 */
export function deletePerformanceAssessmentTemplateList(ids: number[]) {
  return requestClient.delete<boolean>(
    '/hrm/performance/assessment-template/delete-list',
    { params: { ids: ids.join(',') } },
  );
}

/** 查询考核指标模板 */
export function getPerformanceAssessmentTemplate(id: number) {
  return requestClient.get<HrmPerformanceAssessmentTemplateRespVO>(
    `/hrm/performance/assessment-template/get?id=${id}`,
  );
}

/** 查询考核指标模板分页 */
export function getPerformanceAssessmentTemplatePage(
  params: HrmPerformanceAssessmentTemplatePageReqVO,
) {
  return requestClient.get<PageResult<HrmPerformanceAssessmentTemplateRespVO>>(
    '/hrm/performance/assessment-template/page',
    { params },
  );
}

/** 查询考核指标模板精简列表 */
export function getSimplePerformanceAssessmentTemplateList() {
  return requestClient.get<HrmPerformanceAssessmentTemplateRespVO[]>(
    '/hrm/performance/assessment-template/simple-list',
  );
}
