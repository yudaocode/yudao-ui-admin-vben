import { requestClient } from '#/api/request';

/** 会员配置保存 Request VO */
export interface MemberConfigSaveReqVO {
  pointTradeDeductEnable: boolean; // 积分抵扣开关
  pointTradeDeductUnitPrice: number; // 积分抵扣，单位：分
  pointTradeDeductMaxPrice: number; // 积分抵扣最大值
  pointTradeGivePoint: number; // 1 元赠送多少分
}

/** 会员配置 Response VO */
export interface MemberConfigRespVO {
  id: number; // 自增主键
  pointTradeDeductEnable: boolean; // 积分抵扣开关
  pointTradeDeductUnitPrice: number; // 积分抵扣，单位：分
  pointTradeDeductMaxPrice: number; // 积分抵扣最大值
  pointTradeGivePoint: number; // 1 元赠送多少分
}

/** 保存会员配置 */
export function saveConfig(data: MemberConfigSaveReqVO) {
  return requestClient.put<boolean>('/member/config/save', data);
}

/** 查询会员配置 */
export function getConfig() {
  return requestClient.get<MemberConfigRespVO | null>('/member/config/get');
}
