import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 产品SIP分页 Request VO */
export interface MesMdProductSipPageReqVO extends PageParam {
  itemId?: number; // 物料产品ID
  title?: string; // 标题
}

/** MES 产品SIP新增/修改 Request VO */
export interface MesMdProductSipSaveReqVO {
  id?: number; // SIP编号
  itemId: number; // 物料产品ID
  sort: number; // 排列顺序
  processId?: number; // 工序ID
  title: string; // 标题
  description?: string; // 详细描述
  url?: string; // 图片地址
  remark?: string; // 备注
}

/** MES 产品SIP Response VO */
export interface MesMdProductSipRespVO {
  id: number; // SIP编号
  itemId: number; // 物料产品ID
  sort: number; // 排列顺序
  processId?: number; // 工序ID
  title: string; // 标题
  description?: string; // 详细描述
  url?: string; // 图片地址
  remark?: string; // 备注
  createTime: Date; // 创建时间
  processCode?: string; // 工序编号
  processName?: string; // 工序名称
}

/** 新增产品 SIP */
export function createProductSip(data: MesMdProductSipSaveReqVO) {
  return requestClient.post<number>('/mes/md/product-sip/create', data);
}

/** 修改产品 SIP */
export function updateProductSip(data: MesMdProductSipSaveReqVO) {
  return requestClient.put<boolean>('/mes/md/product-sip/update', data);
}

/** 删除产品 SIP */
export function deleteProductSip(id: number) {
  return requestClient.delete<boolean>(`/mes/md/product-sip/delete?id=${id}`);
}

/** 查询产品 SIP 详情 */
export function getProductSip(id: number) {
  return requestClient.get<MesMdProductSipRespVO>(
    `/mes/md/product-sip/get?id=${id}`,
  );
}

/** 查询产品 SIP 分页 */
export function getProductSipPage(params: MesMdProductSipPageReqVO) {
  return requestClient.get<PageResult<MesMdProductSipRespVO>>(
    '/mes/md/product-sip/page',
    { params },
  );
}

/** 根据物料产品编号查询产品 SIP 列表 */
export function getProductSipListByItemId(itemId: number) {
  return requestClient.get<MesMdProductSipRespVO[]>(
    `/mes/md/product-sip/list-by-item-id?itemId=${itemId}`,
  );
}
