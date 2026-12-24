import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 短信模板分页 Request VO */
export interface SmsTemplatePageReqVO extends PageParam {
  type?: number; // 短信类型，参见 SmsTemplateTypeEnum 枚举类
  status?: number; // 开启状态，参见 CommonStatusEnum 枚举类
  code?: string; // 模板编码，模糊匹配
  content?: string; // 模板内容，模糊匹配
  apiTemplateId?: string; // 短信 API 的模板编号，模糊匹配
  channelId?: number; // 短信渠道编号
  createTime?: string[]; // 创建时间
}

/** 短信模板创建/修改 Request VO */
export interface SmsTemplateSaveReqVO {
  id?: number; // 编号
  type: number; // 短信类型，参见 SmsTemplateTypeEnum 枚举类
  status: number; // 开启状态，参见 CommonStatusEnum 枚举类
  code: string; // 模板编码
  name: string; // 模板名称
  content: string; // 模板内容
  remark?: string; // 备注
  apiTemplateId: string; // 短信 API 的模板编号
  channelId: number; // 短信渠道编号
}

/** 短信模板 Response VO */
export interface SmsTemplateRespVO {
  id: number; // 编号
  type: number; // 短信类型，参见 SmsTemplateTypeEnum 枚举类
  status: number; // 开启状态，参见 CommonStatusEnum 枚举类
  code: string; // 模板编码
  name: string; // 模板名称
  content: string; // 模板内容
  params?: string[]; // 参数数组
  remark?: string; // 备注
  apiTemplateId: string; // 短信 API 的模板编号
  channelId: number; // 短信渠道编号
  channelCode: string; // 短信渠道编码
  createTime: Date; // 创建时间
}

/** 短信模板的精简 Response VO */
export interface SmsTemplateSimpleRespVO {
  id: number; // 编号
  name: string; // 模板名称
  code: string; // 模板编码
  status: number; // 开启状态，参见 CommonStatusEnum 枚举类
}

/** 短信模板的发送 Request VO */
export interface SmsTemplateSendReqVO {
  mobile: string; // 手机号
  templateCode: string; // 模板编码
  templateParams?: Record<string, any>; // 模板参数
}

/** 查询短信模板分页 */
export function getSmsTemplatePage(params: SmsTemplatePageReqVO) {
  return requestClient.get<PageResult<SmsTemplateRespVO>>(
    '/system/sms-template/page',
    { params },
  );
}

/** 查询短信模板精简列表 */
export function getSimpleSmsTemplateList() {
  return requestClient.get<SmsTemplateSimpleRespVO[]>(
    '/system/sms-template/simple-list',
  );
}

/** 查询短信模板 */
export function getSmsTemplate(id: number) {
  return requestClient.get<SmsTemplateRespVO>(
    `/system/sms-template/get?id=${id}`,
  );
}

/** 新增短信模板 */
export function createSmsTemplate(data: SmsTemplateSaveReqVO) {
  return requestClient.post<number>('/system/sms-template/create', data);
}

/** 更新短信模板 */
export function updateSmsTemplate(data: SmsTemplateSaveReqVO) {
  return requestClient.put<boolean>('/system/sms-template/update', data);
}

/** 删除短信模板 */
export function deleteSmsTemplate(id: number) {
  return requestClient.delete<boolean>(`/system/sms-template/delete?id=${id}`);
}

/** 批量删除短信模板 */
export function deleteSmsTemplateList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/sms-template/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出短信模板 Excel */
export function exportSmsTemplate(params: SmsTemplatePageReqVO) {
  return requestClient.download('/system/sms-template/export-excel', {
    params,
  });
}

/** 发送短信 */
export function sendSms(data: SmsTemplateSendReqVO) {
  return requestClient.post<number>('/system/sms-template/send-sms', data);
}
