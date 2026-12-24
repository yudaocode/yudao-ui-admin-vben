import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 站内信模版分页 Request VO */
export interface NotifyTemplatePageReqVO extends PageParam {
  code?: string; // 模版编码
  name?: string; // 模版名称
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 站内信模版创建/修改 Request VO */
export interface NotifyTemplateSaveReqVO {
  id?: number; // ID
  name: string; // 模版名称
  code: string; // 模版编码
  type: number; // 模版类型，对应 system_notify_template_type 字典
  nickname: string; // 发送人名称
  content: string; // 模版内容
  status: number; // 状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
}

/** 站内信模版 Response VO */
export interface NotifyTemplateRespVO {
  id: number; // ID
  name: string; // 模版名称
  code: string; // 模版编码
  type: number; // 模版类型，对应 system_notify_template_type 字典
  nickname: string; // 发送人名称
  content: string; // 模版内容
  params?: string[]; // 参数数组
  status: number; // 状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 站内信模版的精简 Response VO */
export interface NotifyTemplateSimpleRespVO {
  id: number; // 编号
  name: string; // 模版名称
  code: string; // 模版编码
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 站内信模板的发送 Request VO */
export interface NotifyTemplateSendReqVO {
  userId: number; // 用户编号
  userType: number; // 用户类型，参见 UserTypeEnum 枚举
  templateCode: string; // 模板编码
  templateParams?: Record<string, any>; // 模板参数
}

/** 查询站内信模版分页 */
export function getNotifyTemplatePage(params: NotifyTemplatePageReqVO) {
  return requestClient.get<PageResult<NotifyTemplateRespVO>>(
    '/system/notify-template/page',
    { params },
  );
}

/** 查询站内信模版精简列表 */
export function getSimpleNotifyTemplateList() {
  return requestClient.get<NotifyTemplateSimpleRespVO[]>(
    '/system/notify-template/simple-list',
  );
}

/** 查询站内信模版 */
export function getNotifyTemplate(id: number) {
  return requestClient.get<NotifyTemplateRespVO>(
    `/system/notify-template/get?id=${id}`,
  );
}

/** 新增站内信模版 */
export function createNotifyTemplate(data: NotifyTemplateSaveReqVO) {
  return requestClient.post<number>('/system/notify-template/create', data);
}

/** 更新站内信模版 */
export function updateNotifyTemplate(data: NotifyTemplateSaveReqVO) {
  return requestClient.put<boolean>('/system/notify-template/update', data);
}

/** 删除站内信模版 */
export function deleteNotifyTemplate(id: number) {
  return requestClient.delete<boolean>(
    `/system/notify-template/delete?id=${id}`,
  );
}

/** 批量删除站内信模版 */
export function deleteNotifyTemplateList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/notify-template/delete-list?ids=${ids.join(',')}`,
  );
}

/** 发送站内信 */
export function sendNotify(data: NotifyTemplateSendReqVO) {
  return requestClient.post<number>(
    '/system/notify-template/send-notify',
    data,
  );
}
