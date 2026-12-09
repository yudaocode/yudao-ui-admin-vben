import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 转账单分页 Request VO */
export interface PayTransferPageReqVO extends PageParam {
  no?: string; // 转账单号
  appId?: number; // 应用编号
  channelCode?: string; // 渠道编码，参见 PayChannelEnum 枚举
  merchantOrderId?: string; // 商户转账单编号
  status?: number; // 转账状态，参见 PayTransferStatusEnum 枚举
  userName?: string; // 收款人姓名
  userAccount?: string; // 收款人账号
  channelTransferNo?: string; // 渠道转账单号
  createTime?: string[]; // 创建时间
}

/** 转账单 Response VO */
export interface PayTransferRespVO {
  id: number; // 编号
  no: string; // 转账单号
  appId: number; // 应用编号
  appName: string; // 应用名称
  channelId: number; // 转账渠道编号
  channelCode: string; // 转账渠道编码，参见 PayChannelEnum 枚举
  merchantTransferId: string; // 商户转账单编号
  status: number; // 转账状态，参见 PayTransferStatusEnum 枚举
  successTime?: Date; // 转账成功时间
  price: number; // 转账金额
  subject: string; // 转账标题
  userName?: string; // 收款人姓名
  userAccount: string; // 收款人账号
  notifyUrl: string; // 异步通知商户地址
  userIp: string; // 用户 IP
  channelExtras?: Record<string, string>; // 渠道的额外参数
  channelTransferNo?: string; // 渠道转账单号
  channelErrorCode?: string; // 调用渠道的错误码
  channelErrorMsg?: string; // 调用渠道的错误提示
  channelNotifyData?: string; // 渠道的同步/异步通知的内容
  createTime: Date; // 创建时间
}

/** 查询转账单分页 */
export function getTransferPage(params: PayTransferPageReqVO) {
  return requestClient.get<PageResult<PayTransferRespVO>>(
    '/pay/transfer/page',
    { params },
  );
}

/** 查询转账单 */
export function getTransfer(id: number) {
  return requestClient.get<PayTransferRespVO>(`/pay/transfer/get?id=${id}`);
}

/** 导出转账单 Excel */
export function exportTransfer(params: PayTransferPageReqVO) {
  return requestClient.download('/pay/transfer/export-excel', { params });
}
