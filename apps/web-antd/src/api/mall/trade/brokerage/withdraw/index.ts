import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 佣金提现分页 Request VO */
export interface BrokerageWithdrawPageReqVO extends PageParam {
  userId?: number; // 用户编号
  type?: number; // 提现类型
  userName?: string; // 真实姓名
  userAccount?: string; // 账号
  bankName?: string; // 银行名称
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** 佣金提现 Response VO */
export interface BrokerageWithdrawRespVO {
  id: number; // 编号
  userId: number; // 用户编号
  userNickname: string; // 用户昵称
  price: number; // 提现金额
  feePrice: number; // 提现手续费
  totalPrice: number; // 当前总佣金
  type: number; // 提现类型
  userName?: string; // 真实姓名
  userAccount?: string; // 收款账号
  bankName?: string; // 银行名称
  bankAddress?: string; // 开户地址
  qrCodeUrl?: string; // 收款码
  status: number; // 状态
  auditReason?: string; // 审核驳回原因
  auditTime?: Date; // 审核时间
  remark?: string; // 备注
  payTransferId?: number; // 转账单编号
  transferErrorMsg?: string; // 转账错误提示
  createTime: Date; // 创建时间
}

/** 驳回申请 Request VO */
export interface BrokerageWithdrawRejectReqVO {
  id: number; // 编号
  auditReason: string; // 审核驳回原因
}

/** 查询佣金提现分页 */
export function getBrokerageWithdrawPage(params: BrokerageWithdrawPageReqVO) {
  return requestClient.get<PageResult<BrokerageWithdrawRespVO>>(
    '/trade/brokerage-withdraw/page',
    { params },
  );
}

/** 通过佣金提现申请 */
export function approveBrokerageWithdraw(id: number) {
  return requestClient.put<boolean>(
    `/trade/brokerage-withdraw/approve?id=${id}`,
  );
}

/** 驳回佣金提现申请 */
export function rejectBrokerageWithdraw(data: BrokerageWithdrawRejectReqVO) {
  return requestClient.put<boolean>('/trade/brokerage-withdraw/reject', data);
}
