import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 通知公告分页 Request VO */
export interface NoticePageReqVO extends PageParam {
  title?: string; // 通知公告名称，模糊匹配
  status?: number; // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 通知公告创建/修改 Request VO */
export interface NoticeSaveReqVO {
  id?: number; // 岗位公告编号
  title: string; // 公告标题
  type: number; // 公告类型，参见 NoticeTypeEnum 枚举
  content: string; // 公告内容
  status: number; // 状态，参见 CommonStatusEnum 枚举类
}

/** 通知公告信息 Response VO */
export interface NoticeRespVO {
  id: number; // 通知公告序号
  title: string; // 公告标题
  type: number; // 公告类型，参见 NoticeTypeEnum 枚举
  content: string; // 公告内容
  status: number; // 状态，参见 CommonStatusEnum 枚举类
  createTime: Date; // 创建时间
}

/** 查询通知公告分页 */
export function getNoticePage(params: NoticePageReqVO) {
  return requestClient.get<PageResult<NoticeRespVO>>('/system/notice/page', {
    params,
  });
}

/** 查询通知公告详情 */
export function getNotice(id: number) {
  return requestClient.get<NoticeRespVO>(`/system/notice/get?id=${id}`);
}

/** 新增通知公告 */
export function createNotice(data: NoticeSaveReqVO) {
  return requestClient.post<number>('/system/notice/create', data);
}

/** 修改通知公告 */
export function updateNotice(data: NoticeSaveReqVO) {
  return requestClient.put<boolean>('/system/notice/update', data);
}

/** 删除通知公告 */
export function deleteNotice(id: number) {
  return requestClient.delete<boolean>(`/system/notice/delete?id=${id}`);
}

/** 批量删除通知公告 */
export function deleteNoticeList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/notice/delete-list?ids=${ids.join(',')}`,
  );
}

/** 推送通知公告：transport 为推送方式 WEBSOCKET、SSE */
export function pushNotice(id: number, transport: 'SSE' | 'WEBSOCKET') {
  return requestClient.post<boolean>('/system/notice/push', undefined, {
    params: { id, transport },
  });
}
