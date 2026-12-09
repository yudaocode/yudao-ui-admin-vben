import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 短信日志分页 Request VO */
export interface SmsLogPageReqVO extends PageParam {
  channelId?: number; // 短信渠道编号
  templateId?: number; // 模板编号
  mobile?: string; // 手机号
  sendStatus?: number; // 发送状态，参见 SmsSendStatusEnum 枚举类
  sendTime?: string[]; // 发送时间
  receiveStatus?: number; // 接收状态，参见 SmsReceiveStatusEnum 枚举类
  receiveTime?: string[]; // 接收时间
}

/** 短信日志 Response VO */
export interface SmsLogRespVO {
  id: number; // 编号
  channelId: number; // 短信渠道编号
  channelCode: string; // 短信渠道编码
  templateId: number; // 模板编号
  templateCode: string; // 模板编码
  templateType: number; // 短信类型，参见 SmsTemplateTypeEnum 枚举类
  templateContent: string; // 短信内容
  templateParams: Record<string, any>; // 短信参数
  apiTemplateId: string; // 短信 API 的模板编号
  mobile: string; // 手机号
  userId?: number; // 用户编号
  userType?: number; // 用户类型，参见 UserTypeEnum 枚举
  sendStatus: number; // 发送状态，参见 SmsSendStatusEnum 枚举类
  sendTime?: string; // 发送时间
  apiSendCode?: string; // 短信 API 发送结果的编码
  apiSendMsg?: string; // 短信 API 发送失败的提示
  apiRequestId?: string; // 短信 API 发送返回的唯一请求 ID
  apiSerialNo?: string; // 短信 API 发送返回的序号
  receiveStatus: number; // 接收状态，参见 SmsReceiveStatusEnum 枚举类
  receiveTime?: string; // 接收时间
  apiReceiveCode?: string; // API 接收结果的编码
  apiReceiveMsg?: string; // API 接收结果的说明
  createTime: string; // 创建时间
}

/** 查询短信日志分页 */
export function getSmsLogPage(params: SmsLogPageReqVO) {
  return requestClient.get<PageResult<SmsLogRespVO>>('/system/sms-log/page', {
    params,
  });
}

/** 导出短信日志 Excel */
export function exportSmsLog(params: SmsLogPageReqVO) {
  return requestClient.download('/system/sms-log/export-excel', { params });
}
