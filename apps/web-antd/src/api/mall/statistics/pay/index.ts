import { requestClient } from '#/api/request';

/** 支付统计 Response VO */
export interface PaySummaryRespVO {
  rechargePrice: number; // 充值金额，单位：分
}

/** 查询充值金额 */
export function getWalletRechargePrice() {
  return requestClient.get<PaySummaryRespVO>('/statistics/pay/summary');
}
