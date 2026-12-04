import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace ReportAjShareApi {
  /** 分享记录：任何接口都不返回分享码，只返回 passwordEnabled */
  export interface Share {
    id?: number;
    code: string;
    validDays: number; // 有效天数：0 永久，见 DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS
    expireTime?: Date; // 过期时间：永久有效时为空
    url: string; // 应用内路径：展示、复制前用 resolveShareUrl 补全
    reportCode: string;
    reportName: string;
    reportType?: string; // 报表类型：打印模板为 print
    passwordEnabled: boolean; // 是否设置了分享码
    createTime?: Date;
    updateTime?: Date; // 创建或最近一次延期的时间
  }

  /** 分享分页查询条件 */
  export interface SharePageReq extends PageParam {
    code?: string;
    reportCode?: string;
    reportName?: string;
    validDays?: number;
  }

  /** 创建分享请求 */
  export interface ShareCreateReq {
    reportCode: string;
    validDays: number;
    passwordEnabled: boolean; // 是否设置分享码
    password?: string; // 自定义分享码：4 ~ 10 位字母或数字，不填时随机生成 4 位
  }

  /** 创建分享响应 */
  export interface ShareCreateResp {
    code: string;
    url: string; // 应用内路径：展示、复制前用 resolveShareUrl 补全
    password?: string; // 分享码：只在创建时返回一次，可能为空
    expireTime?: Date; // 过期时间：永久有效时为空
  }

  /** 分享延期请求 */
  export interface ShareDelayReq {
    id: number;
    validDays: number; // 延期天数：1、7、30
  }
}

/** 创建分享 */
export function createShare(data: ReportAjShareApi.ShareCreateReq) {
  return requestClient.post<ReportAjShareApi.ShareCreateResp>(
    '/report/aj/share/create',
    data,
  );
}

/** 查询分享分页 */
export function getSharePage(params: ReportAjShareApi.SharePageReq) {
  return requestClient.get<PageResult<ReportAjShareApi.Share>>(
    '/report/aj/share/page',
    { params },
  );
}

/** 分享延期 */
export function delayShare(data: ReportAjShareApi.ShareDelayReq) {
  return requestClient.put<boolean>('/report/aj/share/delay', data);
}

/** 删除分享 */
export function deleteShare(id: number) {
  return requestClient.delete<boolean>(`/report/aj/share/delete?id=${id}`);
}

/** 批量删除分享 */
export function deleteShareList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/report/aj/share/delete-list?ids=${ids.join(',')}`,
  );
}
