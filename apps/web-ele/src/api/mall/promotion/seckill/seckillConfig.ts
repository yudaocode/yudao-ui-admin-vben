import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 秒杀时段分页 Request VO */
export interface SeckillConfigPageReqVO extends PageParam {
  name?: string; // 秒杀时段名称
  status?: number; // 状态
}

/** 秒杀时段 Response VO */
export interface SeckillConfigRespVO {
  name: string; // 秒杀时段名称
  startTime: string; // 开始时间点
  endTime: string; // 结束时间点
  sliderPicUrls: string[]; // 秒杀轮播图
  status: number; // 状态
  id: number; // 编号
  seckillActivityCount: number; // 秒杀活动数量
  createTime: Date; // 创建时间
}

/** 秒杀时段创建 Request VO */
export interface SeckillConfigCreateReqVO {
  name: string; // 秒杀时段名称
  startTime: string; // 开始时间点
  endTime: string; // 结束时间点
  sliderPicUrls: string[]; // 秒杀轮播图
  status: number; // 状态
}

/** 秒杀时段更新 Request VO */
export interface SeckillConfigUpdateReqVO {
  name: string; // 秒杀时段名称
  startTime: string; // 开始时间点
  endTime: string; // 结束时间点
  sliderPicUrls: string[]; // 秒杀轮播图
  status: number; // 状态
  id: number; // 编号
}

/** 修改时段配置状态 Request VO */
export interface SeckillConfigUpdateStatusReqVo {
  id: number; // 时段配置编号
  status: number; // 状态，见 CommonStatusEnum 枚举
}

/** 获得秒杀时间段分页 */
export function getSeckillConfigPage(params: SeckillConfigPageReqVO) {
  return requestClient.get<PageResult<SeckillConfigRespVO>>(
    '/promotion/seckill-config/page',
    { params },
  );
}

/** 获得所有秒杀时段列表 */
export function getSeckillConfigList() {
  return requestClient.get<SeckillConfigRespVO[]>(
    '/promotion/seckill-config/list',
  );
}

/** 获得秒杀时段 */
export function getSeckillConfig(id: number) {
  return requestClient.get<SeckillConfigRespVO>(
    `/promotion/seckill-config/get?id=${id}`,
  );
}

/** 创建秒杀时段 */
export function createSeckillConfig(data: SeckillConfigCreateReqVO) {
  return requestClient.post<number>('/promotion/seckill-config/create', data);
}

/** 更新秒杀时段 */
export function updateSeckillConfig(data: SeckillConfigUpdateReqVO) {
  return requestClient.put<boolean>('/promotion/seckill-config/update', data);
}

/** 删除秒杀时段 */
export function deleteSeckillConfig(id: number) {
  return requestClient.delete<boolean>(
    `/promotion/seckill-config/delete?id=${id}`,
  );
}

/** 修改时段配置状态 */
export function updateSeckillConfigStatus(id: number, status: number) {
  return requestClient.put<boolean>('/promotion/seckill-config/update-status', {
    id,
    status,
  });
}
