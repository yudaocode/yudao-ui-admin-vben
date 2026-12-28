import { requestClient } from '#/api/request';

/** 公众号统计数据查询 Request VO */
export interface MpStatisticsGetReqVO {
  accountId: number; // 公众号账号的编号
  date: Date[]; // 查询时间范围
}

/** 某一天的粉丝增减数据 Response VO */
export interface MpStatisticsUserSummaryRespVO {
  refDate: Date; // 日期
  userSource: number; // 粉丝来源
  newUser: number; // 新关注的粉丝数量
  cancelUser: number; // 取消关注的粉丝数量
}

/** 某一天的粉丝累计数据 Response VO */
export interface MpStatisticsUserCumulateRespVO {
  refDate: Date; // 日期
  cumulateUser: number; // 累计粉丝量
}

/** 某一天的消息发送概况数据 Response VO */
export interface MpStatisticsUpstreamMessageRespVO {
  refDate: Date; // 日期
  messageUser: number; // 上行发送了（向公众号发送了）消息的粉丝数
  messageCount: number; // 上行发送了消息的消息总数
}

/** 某一天的接口分析数据 Response VO */
export interface MpStatisticsInterfaceSummaryRespVO {
  refDate: Date; // 日期
  callbackCount: number; // 通过服务器配置地址获得消息后，被动回复粉丝消息的次数
  failCount: number; // 上述动作的失败次数
  totalTimeCost: number; // 总耗时，除以 callback_count 即为平均耗时
  maxTimeCost: number; // 最大耗时
}

/** 查询消息发送概况数据 */
export function getUpstreamMessage(params: MpStatisticsGetReqVO) {
  return requestClient.get<MpStatisticsUpstreamMessageRespVO[]>(
    '/mp/statistics/upstream-message',
    {
      params,
    },
  );
}

/** 查询粉丝增减数据 */
export function getUserSummary(params: MpStatisticsGetReqVO) {
  return requestClient.get<MpStatisticsUserSummaryRespVO[]>(
    '/mp/statistics/user-summary',
    {
      params,
    },
  );
}

/** 查询粉丝累计数据 */
export function getUserCumulate(params: MpStatisticsGetReqVO) {
  return requestClient.get<MpStatisticsUserCumulateRespVO[]>(
    '/mp/statistics/user-cumulate',
    {
      params,
    },
  );
}

/** 查询接口分析数据 */
export function getInterfaceSummary(params: MpStatisticsGetReqVO) {
  return requestClient.get<MpStatisticsInterfaceSummaryRespVO[]>(
    '/mp/statistics/interface-summary',
    {
      params,
    },
  );
}
