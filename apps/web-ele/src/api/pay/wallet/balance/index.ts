import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 用户钱包明细 Request VO */
export interface PayWalletUserReqVO {
  userId: number; // 用户编号
}

/** 会员钱包分页 Request VO */
export interface PayWalletPageReqVO extends PageParam {
  userId?: number; // 用户编号
  userType?: number; // 用户类型
  createTime?: string[]; // 创建时间
}

/** 修改钱包余额 Request VO */
export interface PayWalletUpdateBalanceReqVO {
  userId: number; // 用户编号
  balance: number; // 变动余额，正数为增加，负数为减少
}

/** 用户钱包 Response VO */
export interface PayWalletRespVO {
  id: number; // 编号
  userId: number; // 用户编号
  userType: number; // 用户类型
  balance: number; // 余额，单位分
  totalExpense: number; // 累计支出，单位分
  totalRecharge: number; // 累计充值，单位分
  freezePrice: number; // 冻结金额，单位分
  createTime: Date; // 创建时间
}

/** 获得用户钱包明细 */
export function getWallet(params: PayWalletUserReqVO) {
  return requestClient.get<PayWalletRespVO>('/pay/wallet/get', { params });
}

/** 获得会员钱包分页 */
export function getWalletPage(params: PayWalletPageReqVO) {
  return requestClient.get<PageResult<PayWalletRespVO>>('/pay/wallet/page', {
    params,
  });
}

/** 更新会员用户余额 */
export function updateWalletBalance(data: PayWalletUpdateBalanceReqVO) {
  return requestClient.put<boolean>('/pay/wallet/update-balance', data);
}
