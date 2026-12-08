import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 管理后台 - IM 敏感词分页 Request VO */
export interface ImSensitiveWordPageReqVO extends PageParam {
  word?: string; // 敏感词，模糊匹配
  status?: number; // 状态，参见 CommonStatusEnum 枚举类
  createTime?: Date[]; // 创建时间
}

/** 管理后台 - IM 敏感词新增/修改 Request VO */
export interface ImSensitiveWordSaveReqVO {
  id?: number; // 敏感词编号
  word: string; // 敏感词
  status: number; // 状态，参见 CommonStatusEnum 枚举类
}

/** 管理后台 - IM 敏感词 Response VO */
export interface ImSensitiveWordRespVO {
  id: number; // 敏感词编号
  word: string; // 敏感词
  status: number; // 状态，参见 CommonStatusEnum 枚举类
  creator?: string; // 创建人
  creatorName?: string; // 创建人昵称
  createTime: Date; // 创建时间
}

/** 获得敏感词分页 */
export function getManagerSensitiveWordPage(params: ImSensitiveWordPageReqVO) {
  return requestClient.get<PageResult<ImSensitiveWordRespVO>>(
    '/im/manager/sensitive-word/page',
    { params },
  );
}

/** 获得敏感词详情 */
export function getManagerSensitiveWord(id: number) {
  return requestClient.get<ImSensitiveWordRespVO>(
    '/im/manager/sensitive-word/get',
    { params: { id } },
  );
}

/** 新增敏感词 */
export function createManagerSensitiveWord(data: ImSensitiveWordSaveReqVO) {
  return requestClient.post<number>('/im/manager/sensitive-word/create', data);
}

/** 修改敏感词 */
export function updateManagerSensitiveWord(data: ImSensitiveWordSaveReqVO) {
  return requestClient.put<boolean>('/im/manager/sensitive-word/update', data);
}

/** 删除敏感词 */
export function deleteManagerSensitiveWord(id: number) {
  return requestClient.delete<boolean>('/im/manager/sensitive-word/delete', {
    params: { id },
  });
}

/** 批量删除敏感词 */
export function deleteManagerSensitiveWordList(ids: number[]) {
  return requestClient.delete<boolean>(
    '/im/manager/sensitive-word/delete-list',
    { params: { ids: ids.join(',') } },
  );
}
