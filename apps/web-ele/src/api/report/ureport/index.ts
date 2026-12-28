import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** UReport2 报表模板 Response VO */
export interface UReport2FileRespVO {
  id: number; // 编号
  name: string; // 模板名称，不包含存储前缀
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
}

/** UReport2 报表模板分页 Request VO */
export interface UReport2FilePageReqVO extends PageParam {
  name?: string; // 模板名称，模糊匹配
}

const headers = { isVisitTenant: false }; // 设计器、预览页使用登录租户，列表、删除也不设访问租户

/** 查询 UReport2 报表模板分页 */
export function getUReportFilePage(params: UReport2FilePageReqVO) {
  return requestClient.get<PageResult<UReport2FileRespVO>>(
    '/report/ureport2/file/page',
    { params, headers },
  );
}

/** 删除 UReport2 报表模板 */
export function deleteUReportFile(id: number) {
  return requestClient.delete<boolean>(
    `/report/ureport2/file/delete?id=${id}`,
    {
      headers,
    },
  );
}
