import type { PageParam, PageResult } from '@vben/request';

import type { OaVehicleRespVO } from '#/api/oa/vehicle';

import { requestClient } from '#/api/request';

/** OA 用车申请 */
export interface OaVehicleApplyRespVO {
  id?: number; // 编号
  no?: string; // 申请单号
  vehicleId?: number; // 车辆编号
  vehicleNo?: string; // 车牌号
  userId?: number; // 申请人编号
  deptId?: number; // 申请部门编号
  startTime?: Date; // 预计出车时间
  endTime?: Date; // 预计回车时间
  startLocation?: string; // 出车地点
  endLocation?: string; // 预计回车地点
  reason?: string; // 用车事由
  passenger?: string; // 随行人
  status?: number; // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  returnStatus?: number; // 还车状态，字典 oa_vehicle_return_status
  processInstanceId?: string; // 流程实例编号
  remark?: string; // 备注
  fileUrls?: string[]; // 附件地址列表
  userName?: string; // 申请人姓名
  deptName?: string; // 申请部门
  createTime?: Date; // 创建时间
}

/** 用车申请新增/修改 Request VO */
export interface OaVehicleApplySaveReqVO {
  id?: number; // 编号
  vehicleId?: number; // 车辆编号
  startTime?: Date; // 预计出车时间
  endTime?: Date; // 预计回车时间
  startLocation?: string; // 出车地点
  endLocation?: string; // 预计回车地点
  reason?: string; // 用车事由
  passenger?: string; // 随行人
  remark?: string; // 备注
  fileUrls?: string[]; // 附件地址列表
}

/** 用车申请分页 Request VO */
export interface OaVehicleApplyPageReqVO extends PageParam {
  no?: string; // 申请单号
  vehicleNo?: string; // 车牌号
  status?: number; // 审批状态
  returnStatus?: number; // 还车状态
  deptId?: number; // 申请部门编号
  createTime?: string[]; // 创建时间
}

/** 车辆分页 Request VO */
export interface OaVehiclePageReqVO extends PageParam {
  no?: string; // 车牌号
  name?: string; // 车辆名称
  deptId?: number; // 所属部门编号
  category?: string; // 分类
  status?: number; // 状态
  type?: string; // 车型
  brandModel?: string; // 品牌型号
  compulsoryInsuranceExpireTime?: string[]; // 交强险到期时间
  commercialInsuranceExpireTime?: string[]; // 商业险到期时间
  inspectionExpireTime?: string[]; // 年检到期时间
}

/** 查询本人用车申请分页 */
export function getVehicleApplyPage(params: OaVehicleApplyPageReqVO) {
  return requestClient.get<PageResult<OaVehicleApplyRespVO>>(
    '/oa/vehicle-apply/page',
    { params },
  );
}

/** 查询本人用车申请详情 */
export function getVehicleApply(id: number) {
  return requestClient.get<OaVehicleApplyRespVO>('/oa/vehicle-apply/get', {
    params: { id },
  });
}

/** 查询可申请的车辆分页 */
export function getAvailableVehiclePage(params: OaVehiclePageReqVO) {
  return requestClient.get<PageResult<OaVehicleRespVO>>(
    '/oa/vehicle-apply/vehicle-page',
    { params },
  );
}

/** 新增用车申请草稿 */
export function createVehicleApply(data: OaVehicleApplySaveReqVO) {
  return requestClient.post<number>('/oa/vehicle-apply/create', data);
}

/** 更新用车申请草稿 */
export function updateVehicleApply(data: OaVehicleApplySaveReqVO) {
  return requestClient.put<boolean>('/oa/vehicle-apply/update', data);
}

/** 删除用车申请草稿 */
export function deleteVehicleApply(id: number) {
  return requestClient.delete<boolean>('/oa/vehicle-apply/delete', {
    params: { id },
  });
}

/** 提交用车申请 */
export function submitVehicleApply(id: number) {
  return requestClient.put<boolean>('/oa/vehicle-apply/submit', null, {
    params: { id },
  });
}

/** 取消用车申请 */
export function cancelVehicleApply(id: number) {
  return requestClient.put<boolean>('/oa/vehicle-apply/cancel', null, {
    params: { id },
  });
}
