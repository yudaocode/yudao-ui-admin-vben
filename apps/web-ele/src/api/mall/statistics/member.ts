import type { DataComparisonRespVO } from '#/api/mall/statistics/common';

import { formatDateTime } from '@vben/utils';

import dayjs from 'dayjs';

import { requestClient } from '#/api/request';

/** 会员统计 Response VO */
export interface MemberSummaryRespVO {
  userCount: number; // 会员数量
  rechargeUserCount: number; // 充值会员数量
  rechargePrice: number; // 充值金额，单位：分
  expensePrice: number; // 支出金额，单位：分
}

/** 会员分析 Request VO */
export interface MemberAnalyseReqVO {
  times?: string[]; // 时间范围
}

/** 会员分析 Response VO */
export interface MemberAnalyseRespVO {
  visitUserCount: number; // 访客数量
  orderUserCount: number; // 下单用户数量
  payUserCount: number; // 成交用户数量
  atv: number; // 客单价，单位：分
  comparison: DataComparisonRespVO<MemberAnalyseDataRespVO>; // 对照数据
}

/** 会员分析数据 Response VO */
export interface MemberAnalyseDataRespVO {
  registerUserCount: number; // 会员数量
  visitUserCount: number; // 活跃用户数量
  rechargeUserCount: number; // 充值会员数量
}

/** 会员地区统计 Response VO */
export interface MemberAreaStatisticsRespVO {
  areaId: number; // 省份编号
  areaName: string; // 省份名称
  userCount: number; // 会员数量
  orderCreateUserCount: number; // 下单的会员数量
  orderPayUserCount: number; // 支付订单的会员数量
  orderPayPrice: number; // 订单支付金额，单位：分
}

/** 会员性别统计 Response VO */
export interface MemberSexStatisticsRespVO {
  sex: number; // 性别
  userCount: number; // 会员数量
}

/** 会员终端统计 Response VO */
export interface MemberTerminalStatisticsRespVO {
  terminal: number; // 终端
  userCount: number; // 会员数量
}

/** 会员数量统计 Response VO */
export interface MemberCountRespVO {
  visitUserCount: number; // 用户访问量
  registerUserCount: number; // 注册用户数量
}

/** 会员注册数量 Response VO */
export interface MemberRegisterCountRespVO {
  date: string; // 日期
  count: number; // 数量
}

/** 查询会员统计（实时统计） */
export function getMemberSummary() {
  return requestClient.get<MemberSummaryRespVO>('/statistics/member/summary');
}

/** 查询会员分析数据 */
export function getMemberAnalyse(params: MemberAnalyseReqVO) {
  return requestClient.get<MemberAnalyseRespVO>('/statistics/member/analyse', {
    params: {
      times: [
        dayjs(params.times![0]).format('YYYY-MM-DD HH:mm:ss'),
        dayjs(params.times![1]).format('YYYY-MM-DD HH:mm:ss'),
      ],
    },
  });
}

/** 查询会员统计列表（按省份） */
export function getMemberAreaStatisticsList() {
  return requestClient.get<MemberAreaStatisticsRespVO[]>(
    '/statistics/member/area-statistics-list',
  );
}

/** 查询会员统计列表（按性别） */
export function getMemberSexStatisticsList() {
  return requestClient.get<MemberSexStatisticsRespVO[]>(
    '/statistics/member/sex-statistics-list',
  );
}

/** 查询会员统计列表（按终端） */
export function getMemberTerminalStatisticsList() {
  return requestClient.get<MemberTerminalStatisticsRespVO[]>(
    '/statistics/member/terminal-statistics-list',
  );
}

/** 查询会员数量对照 */
export function getUserCountComparison() {
  return requestClient.get<DataComparisonRespVO<MemberCountRespVO>>(
    '/statistics/member/user-count-comparison',
  );
}

/** 查询会员注册数量列表 */
export function getMemberRegisterCountList(beginTime: Date, endTime: Date) {
  return requestClient.get<MemberRegisterCountRespVO[]>(
    '/statistics/member/register-count-list',
    {
      params: {
        times: [formatDateTime(beginTime), formatDateTime(endTime)],
      },
    },
  );
}
