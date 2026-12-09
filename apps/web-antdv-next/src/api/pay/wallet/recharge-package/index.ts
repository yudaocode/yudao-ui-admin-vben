import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 充值套餐分页 Request VO */
export interface WalletRechargePackagePageReqVO extends PageParam {
  name?: string; // 套餐名
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 充值套餐创建 Request VO */
export interface WalletRechargePackageCreateReqVO {
  name: string; // 套餐名
  payPrice: number; // 支付金额
  bonusPrice: number; // 赠送金额
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 充值套餐更新 Request VO */
export interface WalletRechargePackageUpdateReqVO {
  id: number; // 编号
  name: string; // 套餐名
  payPrice: number; // 支付金额
  bonusPrice: number; // 赠送金额
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 充值套餐 Response VO */
export interface WalletRechargePackageRespVO {
  id: number; // 编号
  name: string; // 套餐名
  payPrice: number; // 支付金额
  bonusPrice: number; // 赠送金额
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** 查询钱包充值套餐分页 */
export function getWalletRechargePackagePage(
  params: WalletRechargePackagePageReqVO,
) {
  return requestClient.get<PageResult<WalletRechargePackageRespVO>>(
    '/pay/wallet-recharge-package/page',
    { params },
  );
}

/** 查询钱包充值套餐 */
export function getWalletRechargePackage(id: number) {
  return requestClient.get<WalletRechargePackageRespVO>(
    `/pay/wallet-recharge-package/get?id=${id}`,
  );
}

/** 新增钱包充值套餐 */
export function createWalletRechargePackage(
  data: WalletRechargePackageCreateReqVO,
) {
  return requestClient.post<number>(
    '/pay/wallet-recharge-package/create',
    data,
  );
}

/** 更新钱包充值套餐 */
export function updateWalletRechargePackage(
  data: WalletRechargePackageUpdateReqVO,
) {
  return requestClient.put<boolean>(
    '/pay/wallet-recharge-package/update',
    data,
  );
}

/** 删除钱包充值套餐 */
export function deleteWalletRechargePackage(id: number) {
  return requestClient.delete<boolean>(
    `/pay/wallet-recharge-package/delete?id=${id}`,
  );
}
