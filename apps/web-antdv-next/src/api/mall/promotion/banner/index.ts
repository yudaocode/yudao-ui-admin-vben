import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** Banner 分页 Request VO */
export interface BannerPageReqVO extends PageParam {
  title?: string; // 标题
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** Banner Response VO */
export interface BannerRespVO {
  title: string; // 标题
  url: string; // 跳转链接
  picUrl: string; // 图片地址
  position: number; // position
  sort: number; // 排序
  status: number; // 状态
  memo?: string; // 备注
  id: number; // 编号
  createTime: Date; // 创建时间
}

/** Banner 创建 Request VO */
export interface BannerCreateReqVO {
  title: string; // 标题
  url: string; // 跳转链接
  picUrl: string; // 图片地址
  position: number; // position
  sort: number; // 排序
  status: number; // 状态
  memo?: string; // 备注
}

/** Banner 更新 Request VO */
export interface BannerUpdateReqVO {
  title: string; // 标题
  url: string; // 跳转链接
  picUrl: string; // 图片地址
  position: number; // position
  sort: number; // 排序
  status: number; // 状态
  memo?: string; // 备注
  id: number; // banner 编号
}

/** 查询 Banner 分页 */
export function getBannerPage(params: BannerPageReqVO) {
  return requestClient.get<PageResult<BannerRespVO>>('/promotion/banner/page', {
    params,
  });
}

/** 查询 Banner */
export function getBanner(id: number) {
  return requestClient.get<BannerRespVO>(`/promotion/banner/get?id=${id}`);
}

/** 新增 Banner */
export function createBanner(data: BannerCreateReqVO) {
  return requestClient.post<number>('/promotion/banner/create', data);
}

/** 更新 Banner */
export function updateBanner(data: BannerUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/banner/update', data);
}

/** 删除 Banner */
export function deleteBanner(id: number) {
  return requestClient.delete<boolean>(`/promotion/banner/delete?id=${id}`);
}
