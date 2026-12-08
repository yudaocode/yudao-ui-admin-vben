import { requestClient } from '#/api/request';

/** MES 假期设置新增/修改 Request VO */
export interface MesCalHolidaySaveReqVO {
  id?: number; // 编号
  day: number | string; // 日期
  type: number; // 日期类型
  remark?: string; // 备注
}

/** MES 假期设置 Response VO */
export interface MesCalHolidayRespVO {
  id: number; // 编号
  day?: number | string; // 日期
  type?: number; // 日期类型
  remark?: string; // 备注
}

/** 假期查询参数 */
export interface HolidayQuery {
  startDay?: string;
  endDay?: string;
}

/** 查询假期设置列表 */
export function getHolidayList(params?: HolidayQuery) {
  return requestClient.get<MesCalHolidayRespVO[]>('/mes/cal/holiday/list', {
    params,
  });
}

/** 根据日期查询假期设置 */
export function getHolidayByDay(day: string) {
  return requestClient.get<MesCalHolidayRespVO>('/mes/cal/holiday/get-by-day', {
    params: { day },
  });
}

/** 保存假期设置 */
export function saveHoliday(data: MesCalHolidaySaveReqVO) {
  return requestClient.post<number>('/mes/cal/holiday/save', data);
}
