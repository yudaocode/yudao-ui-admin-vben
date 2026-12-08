import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 会员标签分页 Request VO */
export interface MemberTagPageReqVO extends PageParam {
  name?: string; // 标签名称
  createTime?: string[]; // 创建时间
}

/** 会员标签创建 Request VO */
export interface MemberTagCreateReqVO {
  name: string; // 标签名称
}

/** 会员标签更新 Request VO */
export interface MemberTagUpdateReqVO {
  id: number; // 编号
  name: string; // 标签名称
}

/** 会员标签 Response VO */
export interface MemberTagRespVO {
  id: number; // 编号
  name: string; // 标签名称
  createTime: Date; // 创建时间
}

/** 创建会员标签 */
export function createTag(data: MemberTagCreateReqVO) {
  return requestClient.post<number>('/member/tag/create', data);
}

/** 更新会员标签 */
export function updateTag(data: MemberTagUpdateReqVO) {
  return requestClient.put<boolean>('/member/tag/update', data);
}

/** 删除会员标签 */
export function deleteTag(id: number) {
  return requestClient.delete<boolean>(`/member/tag/delete?id=${id}`);
}

/** 获得会员标签 */
export function getMemberTag(id: number) {
  return requestClient.get<MemberTagRespVO>(`/member/tag/get?id=${id}`);
}

/** 获取会员标签精简信息列表 */
export function getSimpleTagList() {
  return requestClient.get<MemberTagRespVO[]>('/member/tag/list-all-simple');
}

/** 获得会员标签分页 */
export function getTagPage(params: MemberTagPageReqVO) {
  return requestClient.get<PageResult<MemberTagRespVO>>('/member/tag/page', {
    params,
  });
}
