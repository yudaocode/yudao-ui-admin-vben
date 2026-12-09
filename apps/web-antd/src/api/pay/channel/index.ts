import { requestClient } from '#/api/request';

/** 支付渠道创建 Request VO */
export interface PayChannelCreateReqVO {
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  feeRate: number; // 渠道费率，单位：百分比
  appId: number; // 应用编号
  code: string; // 渠道编码，参见 PayChannelEnum 枚举
  config: string; // 渠道配置的 json 字符串
}

/** 支付渠道更新 Request VO */
export interface PayChannelUpdateReqVO {
  id: number; // 渠道编号
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  feeRate: number; // 渠道费率，单位：百分比
  appId: number; // 应用编号
  config: string; // 渠道配置的json字符串
}

/** 支付渠道 Response VO */
export interface PayChannelRespVO {
  id: number; // 渠道编号
  status: number; // 开启状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  feeRate: number; // 渠道费率，单位：百分比
  appId: number; // 应用编号
  code: string; // 渠道编码，参见 PayChannelEnum 枚举
  config: string; // 配置
  createTime: Date; // 创建时间
}

/** 查询支付渠道 */
export function getChannel(appId: number, code: string) {
  return requestClient.get<PayChannelRespVO>('/pay/channel/get', {
    params: { appId, code },
  });
}

/** 新增支付渠道 */
export function createChannel(data: PayChannelCreateReqVO) {
  return requestClient.post<number>('/pay/channel/create', data);
}

/** 更新支付渠道 */
export function updateChannel(data: PayChannelUpdateReqVO) {
  return requestClient.put<boolean>('/pay/channel/update', data);
}
