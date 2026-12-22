import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** OA 邮件附件 */
interface MailAttachment {
  name: string; // 附件名称
  part: string; // MIME 部件路径
  size: number; // 附件大小，单位字节
}

/** OA 邮件 */
export interface OaMailMessageRespVO {
  id: number; // 邮件编号
  accountId: number; // 邮箱账号编号
  folderId: number; // 文件夹编号
  subject: string; // 主题
  sender?: string; // 发件人
  recipients: string[]; // 收件人
  ccs: string[]; // 抄送人
  receiveTime?: Date; // 接收时间
  readStatus?: boolean; // 是否已读
  hasAttach?: boolean; // 是否有附件
  size?: number; // 邮件大小，单位字节
  content?: string; // 安全 HTML 正文
  replyTos?: string[]; // 回复地址
  attachments?: MailAttachment[]; // 附件信息
}

/** 写信及草稿 Request VO */
export interface OaMailMessageSaveReqVO {
  accountId: number; // 邮箱账号编号
  subject?: string; // 主题
  recipients?: string[]; // 收件人
  ccs?: string[]; // 抄送人
  content?: string; // 正文 HTML
  attachments?: MailAttachment[]; // 原邮件附件，仅用于写信回显
  attachmentParts?: string[]; // 保留的原附件路径，空列表表示移除全部
  draftId?: number; // 原草稿编号
  sourceId?: number; // 回复或转发的原邮件编号
  mode?: string; // 写信方式，参见 OaMailComposeModeEnum 枚举
}

/** 写信预填 Response VO */
export interface OaMailMessageComposeRespVO {
  accountId: number; // 邮箱账号编号
  draftId?: number; // 原草稿编号，编辑草稿时返回
  recipients?: string[]; // 收件人
  ccs?: string[]; // 抄送人
  subject?: string; // 主题
  content?: string; // 正文 HTML
  sourceId?: number; // 回复或转发的原邮件编号
  mode: string; // 写信方式，编辑草稿时返回 new
  attachmentParts?: string[]; // 保留的原附件路径，编辑草稿和转发时返回
  attachments?: MailAttachment[]; // 原邮件附件，编辑草稿和转发时返回
}

/** 邮件分页 Request VO */
export interface OaMailMessagePageReqVO extends PageParam {
  accountId?: number; // 邮箱账号编号
  folderKey?: string; // 文件夹类型
  keyword?: string; // 主题或发件人
  readStatus?: boolean; // 是否已读
  hasAttach?: boolean; // 是否有附件
}

/** 全量同步远端邮件索引，不受列表分页条件影响 */
export function syncMailMessageList(accountId: number) {
  return requestClient.post<number>('/oa/mail-message/sync', null, {
    params: { accountId },
    timeout: 300_000,
  });
}

/** 查询邮件分页 */
export function getMailMessagePage(params: OaMailMessagePageReqVO) {
  return requestClient.get<PageResult<OaMailMessageRespVO>>(
    '/oa/mail-message/page',
    { params },
  );
}

/** 查询邮件详情 */
export function getMailMessage(id: number) {
  return requestClient.get<OaMailMessageRespVO>('/oa/mail-message/get', {
    params: { id },
    timeout: 60_000,
  });
}

/** 修改已读状态 */
export function updateMailMessageRead(id: number, readStatus: boolean) {
  return requestClient.put<boolean>('/oa/mail-message/update-read', null, {
    params: { id, readStatus },
    timeout: 60_000,
  });
}

/** 恢复已删除邮件到收件箱 */
export function restoreMailMessage(id: number) {
  return requestClient.put<boolean>('/oa/mail-message/restore', null, {
    params: { id },
    timeout: 60_000,
  });
}

/** 删除邮件 */
export function deleteMailMessage(id: number) {
  return requestClient.delete<boolean>('/oa/mail-message/delete', {
    params: { id },
    timeout: 60_000,
  });
}

/** 保存草稿（FormData 包含邮件数据和附件） */
export function saveMailMessageDraft(data: FormData) {
  return requestClient.post<number>('/oa/mail-message/save-draft', data, {
    timeout: 120_000,
  });
}

/** 发送邮件，不自动重试 */
export function sendMailMessage(data: FormData) {
  return requestClient.post<string>('/oa/mail-message/send', data, {
    timeout: 120_000,
  });
}

/** 获得写信预填数据 */
export function getMailMessageCompose(id: number, mode: string) {
  return requestClient.get<OaMailMessageComposeRespVO>(
    '/oa/mail-message/compose',
    {
      params: { id, mode },
      timeout: 60_000,
    },
  );
}

/** 下载本人邮件附件 */
export function downloadMailMessageAttachment(id: number, part: string) {
  return requestClient.download('/oa/mail-message/attachment', {
    params: { id, part },
    timeout: 60_000,
  });
}
