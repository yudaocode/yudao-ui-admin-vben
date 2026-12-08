import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 线索分页 Request VO */
export interface CrmCluePageReqVO extends PageParam {
  name?: string; // 线索名称
  transformStatus?: boolean; // 转化状态
  telephone?: string; // 电话
  mobile?: string; // 手机号
  sceneType?: number; // 场景类型，参见 CrmSceneTypeEnum 枚举
  industryId?: number; // 所属行业
  level?: number; // 客户等级
  source?: number; // 客户来源
  followUpStatus?: boolean; // 跟进状态
  createTime?: string[]; // 创建时间
}

/** 线索 Response VO */
export interface CrmClueRespVO {
  id: number; // 编号，主键自增
  name: string; // 线索名称
  followUpStatus: boolean; // 跟进状态
  contactLastTime?: Date; // 最后跟进时间
  contactLastContent?: string; // 最后跟进内容
  contactNextTime?: Date; // 下次联系时间
  ownerUserId?: number; // 负责人编号
  ownerUserName?: string; // 负责人名字
  ownerUserDeptName?: string; // 负责人部门
  transformStatus: boolean; // 转化状态
  customerId: number; // 客户编号
  customerName: string; // 客户名称
  mobile?: string; // 手机号
  telephone?: string; // 电话
  qq?: string; // QQ
  wechat?: string; // wechat
  email?: string; // email
  areaId?: number; // 地区编号
  areaName?: string; // 地区名称
  detailAddress?: string; // 详细地址
  industryId: number; // 所属行业
  level: number; // 客户等级
  source: number; // 客户来源
  remark?: string; // 备注
  creator?: string; // 创建人
  creatorName?: string; // 创建人名字
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
}

/** CRM 线索创建/更新 Request VO */
export interface CrmClueSaveReqVO {
  id?: number; // 编号
  name: string; // 线索名称
  contactLastTime?: Date; // 最后跟进时间
  contactNextTime?: Date; // 下次联系时间
  ownerUserId: number; // 负责人编号
  mobile?: string; // 手机号
  telephone?: string; // 电话
  qq?: string; // QQ
  wechat?: string; // 微信
  email?: string; // 邮箱
  areaId?: number; // 地区编号
  detailAddress?: string; // 详细地址
  industryId?: number; // 所属行业
  level?: number; // 客户等级，参见 CrmCustomerLevelEnum 枚举
  source?: number; // 客户来源
  description?: string; // 客户描述
  remark?: string; // 备注
}

/** 线索转移 Request VO */
export interface CrmClueTransferReqVO {
  id: number; // 线索编号
  newOwnerUserId: number; // 新负责人的用户编号
  oldOwnerPermissionLevel?: number; // 老负责人加入团队后的权限级别，参见 CrmPermissionLevelEnum 枚举
}

/** 查询线索列表 */
export function getCluePage(params: CrmCluePageReqVO) {
  return requestClient.get<PageResult<CrmClueRespVO>>('/crm/clue/page', {
    params,
  });
}

/** 查询线索详情 */
export function getClue(id: number) {
  return requestClient.get<CrmClueRespVO>(`/crm/clue/get?id=${id}`);
}

/** 新增线索 */
export function createClue(data: CrmClueSaveReqVO) {
  return requestClient.post<number>('/crm/clue/create', data);
}

/** 修改线索 */
export function updateClue(data: CrmClueSaveReqVO) {
  return requestClient.put<boolean>('/crm/clue/update', data);
}

/** 删除线索 */
export function deleteClue(id: number) {
  return requestClient.delete<boolean>(`/crm/clue/delete?id=${id}`);
}

/** 导出线索 */
export function exportClue(params: CrmCluePageReqVO) {
  return requestClient.download('/crm/clue/export-excel', { params });
}

/** 线索转移 */
export function transferClue(data: CrmClueTransferReqVO) {
  return requestClient.put<boolean>('/crm/clue/transfer', data);
}

/** 线索转化为客户 */
export function transformClue(id: number) {
  return requestClient.put<boolean>(`/crm/clue/transform?id=${id}`);
}

/** 获得分配给我的、待跟进的线索数量 */
export function getFollowClueCount() {
  return requestClient.get<number>('/crm/clue/follow-count');
}
