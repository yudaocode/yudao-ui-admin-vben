import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 招聘渠道 */
export interface HrmRecruitChannelRespVO {
  id?: number; // 招聘渠道编号
  systemFlag?: boolean; // 是否系统内置
  status?: number; // 状态
  name: string; // 渠道名称
  sort: number; // 显示顺序
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** HRM 招聘渠道新增/修改 Request VO */
export interface HrmRecruitChannelSaveReqVO {
  id?: number; // 招聘渠道编号
  name: string; // 渠道名称
  sort: number; // 显示顺序
  remark?: string; // 备注
}

/** 渠道状态修改 */
export interface HrmRecruitChannelStatusReqVO {
  id: number; // 招聘渠道编号
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 渠道删除 */
export interface HrmRecruitChannelDeleteReqVO {
  id: number; // 待删除招聘渠道编号
  transferChannelId: number; // 承接招聘渠道编号
}

/** HRM 招聘渠道分页 Request VO */
export interface HrmRecruitChannelPageReqVO extends PageParam {
  name?: string; // 渠道名称，模糊匹配
  status?: number; // 状态
}

/** 查询招聘渠道分页 */
export function getRecruitChannelPage(params: HrmRecruitChannelPageReqVO) {
  return requestClient.get<PageResult<HrmRecruitChannelRespVO>>(
    '/hrm/recruit/channel/page',
    { params },
  );
}

/** 查询招聘渠道详情 */
export function getRecruitChannel(id: number) {
  return requestClient.get<HrmRecruitChannelRespVO>(
    `/hrm/recruit/channel/get?id=${id}`,
  );
}

/** 查询招聘渠道精简精简列表 */
export function getSimpleRecruitChannelList() {
  return requestClient.get<HrmRecruitChannelRespVO[]>(
    '/hrm/recruit/channel/simple-list',
  );
}

/** 新增招聘渠道 */
export function createRecruitChannel(data: HrmRecruitChannelSaveReqVO) {
  return requestClient.post<number>('/hrm/recruit/channel/create', data);
}

/** 更新招聘渠道 */
export function updateRecruitChannel(data: HrmRecruitChannelSaveReqVO) {
  return requestClient.put<boolean>('/hrm/recruit/channel/update', data);
}

/** 修改招聘渠道状态 */
export function updateRecruitChannelStatus(data: HrmRecruitChannelStatusReqVO) {
  return requestClient.put<boolean>('/hrm/recruit/channel/update-status', data);
}

/** 删除招聘渠道 */
export function deleteRecruitChannel(data: HrmRecruitChannelDeleteReqVO) {
  return requestClient.delete<boolean>('/hrm/recruit/channel/delete', {
    data,
  });
}
