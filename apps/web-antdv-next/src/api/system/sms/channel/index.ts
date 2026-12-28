import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 短信渠道分页 Request VO */
export interface SmsChannelPageReqVO extends PageParam {
  status?: number; // 启用状态，参见 CommonStatusEnum 枚举
  signature?: string; // 短信签名，模糊匹配
  createTime?: string[]; // 创建时间
}

/** 短信渠道创建/修改 Request VO */
export interface SmsChannelSaveReqVO {
  id?: number; // 编号
  signature: string; // 短信签名
  code: string; // 渠道编码，参见 SmsChannelEnum 枚举
  status: number; // 启用状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  apiKey: string; // 短信 API 的账号
  apiSecret?: string; // 短信 API 的密钥
  callbackUrl?: string; // 短信发送回调 URL
}

/** 短信渠道 Response VO */
export interface SmsChannelRespVO {
  id: number; // 编号
  signature: string; // 短信签名
  code: string; // 渠道编码，参见 SmsChannelEnum 枚举
  status: number; // 启用状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  apiKey: string; // 短信 API 的账号
  apiSecret?: string; // 短信 API 的密钥
  callbackUrl?: string; // 短信发送回调 URL
  createTime: Date; // 创建时间
}

/** 短信渠道的精简 Response VO */
export interface SmsChannelSimpleRespVO {
  id: number; // 编号
  signature: string; // 短信签名
  code: string; // 渠道编码，参见 SmsChannelEnum 枚举
  status: number; // 启用状态，参见 CommonStatusEnum 枚举
}

/** 查询短信渠道分页 */
export function getSmsChannelPage(params: SmsChannelPageReqVO) {
  return requestClient.get<PageResult<SmsChannelRespVO>>(
    '/system/sms-channel/page',
    { params },
  );
}

/** 查询短信渠道精简列表 */
export function getSimpleSmsChannelList() {
  return requestClient.get<SmsChannelSimpleRespVO[]>(
    '/system/sms-channel/simple-list',
  );
}

/** 查询短信渠道 */
export function getSmsChannel(id: number) {
  return requestClient.get<SmsChannelRespVO>(
    `/system/sms-channel/get?id=${id}`,
  );
}

/** 新增短信渠道 */
export function createSmsChannel(data: SmsChannelSaveReqVO) {
  return requestClient.post<number>('/system/sms-channel/create', data);
}

/** 更新短信渠道 */
export function updateSmsChannel(data: SmsChannelSaveReqVO) {
  return requestClient.put<boolean>('/system/sms-channel/update', data);
}

/** 删除短信渠道 */
export function deleteSmsChannel(id: number) {
  return requestClient.delete<boolean>(`/system/sms-channel/delete?id=${id}`);
}

/** 批量删除短信渠道 */
export function deleteSmsChannelList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/sms-channel/delete-list?ids=${ids.join(',')}`,
  );
}
