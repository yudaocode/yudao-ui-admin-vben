import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 岗位分页 Request VO */
export interface PostPageReqVO extends PageParam {
  code?: string; // 岗位编码，模糊匹配
  name?: string; // 岗位名称，模糊匹配
  status?: number; // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 岗位创建/修改 Request VO */
export interface PostSaveReqVO {
  id?: number; // 岗位编号
  name: string; // 岗位名称
  code: string; // 岗位编码
  sort: number; // 显示顺序
  status: number; // 状态，参见 CommonStatusEnum 枚举
  remark?: string; // 备注
}

/** 岗位信息 Response VO */
export interface PostRespVO {
  id: number; // 岗位序号
  name: string; // 岗位名称
  code: string; // 岗位编码
  sort: number; // 显示顺序
  status: number; // 状态，参见 CommonStatusEnum 枚举类
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 岗位信息的精简 Response VO */
export interface PostSimpleRespVO {
  id: number; // 岗位序号
  name: string; // 岗位名称
}

/** 查询岗位列表 */
export function getPostPage(params: PostPageReqVO) {
  return requestClient.get<PageResult<PostRespVO>>('/system/post/page', {
    params,
  });
}

/** 获取岗位精简信息列表 */
export function getSimplePostList() {
  return requestClient.get<PostSimpleRespVO[]>('/system/post/simple-list');
}

/** 查询岗位详情 */
export function getPost(id: number) {
  return requestClient.get<PostRespVO>(`/system/post/get?id=${id}`);
}

/** 新增岗位 */
export function createPost(data: PostSaveReqVO) {
  return requestClient.post<number>('/system/post/create', data);
}

/** 修改岗位 */
export function updatePost(data: PostSaveReqVO) {
  return requestClient.put<boolean>('/system/post/update', data);
}

/** 删除岗位 */
export function deletePost(id: number) {
  return requestClient.delete<boolean>(`/system/post/delete?id=${id}`);
}

/** 批量删除岗位 */
export function deletePostList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/post/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出岗位 */
export function exportPost(params: PostPageReqVO) {
  return requestClient.download('/system/post/export-excel', {
    params,
  });
}
