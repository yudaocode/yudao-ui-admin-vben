import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 支付应用信息分页 Request VO */
export interface PayAppPageReqVO extends PageParam {
  name?: string; // 应用名
  appKey?: string; // 应用标识
  status?: number; // 开启状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 支付应用信息创建 Request VO */
export interface PayAppCreateReqVO {
  appKey: string; // 应用标识
  name: string; // 应用名
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  orderNotifyUrl: string; // 支付结果的回调地址
  refundNotifyUrl: string; // 退款结果的回调地址
  transferNotifyUrl?: string; // 转账结果的回调地址
}

/** 支付应用信息更新 Request VO */
export interface PayAppUpdateReqVO {
  id: number; // 应用编号
  appKey: string; // 应用标识
  name: string; // 应用名
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  orderNotifyUrl: string; // 支付结果的回调地址
  refundNotifyUrl: string; // 退款结果的回调地址
  transferNotifyUrl?: string; // 转账结果的回调地址
}

/** 应用更新状态 Request VO */
export interface PayAppUpdateStatusReqVO {
  id: number; // 应用编号
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 支付应用信息 Response VO */
export interface PayAppRespVO {
  id: number; // 应用编号
  appKey: string; // 应用标识
  name: string; // 应用名
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  orderNotifyUrl: string; // 支付结果的回调地址
  refundNotifyUrl: string; // 退款结果的回调地址
  transferNotifyUrl?: string; // 转账结果的回调地址
  createTime: Date; // 创建时间
}

/** 支付应用信息分页查询 Response VO，相比于支付信息，还会多出应用渠道的开关信息 */
export interface PayAppPageItemRespVO {
  id: number; // 应用编号
  appKey: string; // 应用标识
  name: string; // 应用名
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  orderNotifyUrl: string; // 支付结果的回调地址
  refundNotifyUrl: string; // 退款结果的回调地址
  transferNotifyUrl?: string; // 转账结果的回调地址
  createTime: Date; // 创建时间
  channelCodes: string[]; // 已配置的支付渠道编码
}

/** 查询支付应用分页 */
export function getAppPage(params: PayAppPageReqVO) {
  return requestClient.get<PageResult<PayAppPageItemRespVO>>('/pay/app/page', {
    params,
  });
}

/** 查询支付应用 */
export function getApp(id: number) {
  return requestClient.get<PayAppRespVO>(`/pay/app/get?id=${id}`);
}

/** 新增支付应用 */
export function createApp(data: PayAppCreateReqVO) {
  return requestClient.post<number>('/pay/app/create', data);
}

/** 更新支付应用 */
export function updateApp(data: PayAppUpdateReqVO) {
  return requestClient.put<boolean>('/pay/app/update', data);
}

/** 更新支付应用状态 */
export function updateAppStatus(data: PayAppUpdateStatusReqVO) {
  return requestClient.put<boolean>('/pay/app/update-status', data);
}

/** 删除支付应用 */
export function deleteApp(id: number) {
  return requestClient.delete<boolean>(`/pay/app/delete?id=${id}`);
}

/** 查询支付应用列表 */
export function getAppList() {
  return requestClient.get<PayAppRespVO[]>('/pay/app/list');
}
