import { requestClient } from '#/api/request';

/** 支付统计 Response VO */
export interface PaySummaryRespVO {
  rechargePrice: number; // 充值金额，单位分
}

/** 获取充值金额 */
export function getWalletRechargePrice() {
  return requestClient.get<PaySummaryRespVO>('/statistics/pay/summary');
}
