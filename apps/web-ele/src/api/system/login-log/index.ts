import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 登录日志分页列表 Request VO */
export interface LoginLogPageReqVO extends PageParam {
  userIp?: string; // 用户 IP，模拟匹配
  username?: string; // 用户账号，模拟匹配
  status?: boolean; // 操作状态
  createTime?: string[]; // 登录时间
}

/** 登录日志 Response VO */
export interface LoginLogRespVO {
  id: number; // 日志编号
  logType: number; // 日志类型，参见 LoginLogTypeEnum 枚举类
  userId?: number; // 用户编号
  userType: number; // 用户类型，参见 UserTypeEnum 枚举
  traceId?: string; // 链路追踪编号
  username: string; // 用户账号
  result: number; // 登录结果，参见 LoginResultEnum 枚举类
  userIp: string; // 用户 IP
  userAgent?: string; // 浏览器 UserAgent
  createTime: string; // 登录时间
}

/** 查询登录日志分页 */
export function getLoginLogPage(params: LoginLogPageReqVO) {
  return requestClient.get<PageResult<LoginLogRespVO>>(
    '/system/login-log/page',
    { params },
  );
}

/** 导出登录日志 Excel */
export function exportLoginLog(params: LoginLogPageReqVO) {
  return requestClient.download('/system/login-log/export-excel', { params });
}
