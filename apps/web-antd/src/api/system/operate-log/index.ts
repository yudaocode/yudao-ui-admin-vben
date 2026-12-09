import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 操作日志分页列表 Request VO */
export interface OperateLogPageReqVO extends PageParam {
  userId?: number; // 用户编号
  bizId?: number; // 操作模块业务编号
  type?: string; // 操作模块，模拟匹配
  subType?: string; // 操作名，模拟匹配
  action?: string; // 操作明细，模拟匹配
  createTime?: string[]; // 开始时间
}

/** 操作日志 Response VO */
export interface OperateLogRespVO {
  id: number; // 日志编号
  traceId: string; // 链路追踪编号
  userId: number; // 用户编号
  userName: string; // 用户昵称
  userType: number; // 用户类型，参见 UserTypeEnum 枚举
  type: string; // 操作模块类型
  subType: string; // 操作名
  bizId: number; // 操作模块业务编号
  action?: string; // 操作明细
  extra?: string; // 拓展字段
  requestMethod: string; // 请求方法名
  requestUrl: string; // 请求地址
  userIp: string; // 用户 IP
  userAgent: string; // 浏览器 UserAgent
  createTime: string; // 创建时间
}

/** 查询操作日志分页 */
export function getOperateLogPage(params: OperateLogPageReqVO) {
  return requestClient.get<PageResult<OperateLogRespVO>>(
    '/system/operate-log/page',
    { params },
  );
}

/** 导出操作日志 Excel */
export function exportOperateLog(params: OperateLogPageReqVO) {
  return requestClient.download('/system/operate-log/export-excel', { params });
}
