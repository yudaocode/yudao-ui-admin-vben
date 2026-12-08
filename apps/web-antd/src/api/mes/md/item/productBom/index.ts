import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 产品BOM分页 Request VO */
export interface MesMdProductBomPageReqVO extends PageParam {
  itemId: number; // 物料产品ID
  status?: number; // 是否启用
}

/** MES 产品BOM新增/修改 Request VO */
export interface MesMdProductBomSaveReqVO {
  id?: number; // BOM编号
  itemId: number; // 物料产品ID
  bomItemId: number; // BOM物料ID
  quantity: number; // 物料使用比例
  status?: number; // 是否启用
  remark?: string; // 备注
}

/** MES 产品BOM Response VO */
export interface MesMdProductBomRespVO {
  id: number; // BOM编号
  itemId: number; // 物料产品ID
  bomItemId: number; // BOM物料ID
  quantity: number; // 物料使用比例
  status?: number; // 是否启用
  remark?: string; // 备注
  createTime: Date; // 创建时间
  bomItemCode?: string; // BOM物料编码
  bomItemName?: string; // BOM物料名称
  bomItemSpecification?: string; // BOM物料规格
  unitMeasureName?: string; // 计量单位名称
  itemOrProduct?: string; // 产品物料标识
}

/** 新增产品 BOM */
export function createProductBom(data: MesMdProductBomSaveReqVO) {
  return requestClient.post<number>('/mes/md/product-bom/create', data);
}

/** 修改产品 BOM */
export function updateProductBom(data: MesMdProductBomSaveReqVO) {
  return requestClient.put<boolean>('/mes/md/product-bom/update', data);
}

/** 删除产品 BOM */
export function deleteProductBom(id: number) {
  return requestClient.delete<boolean>(`/mes/md/product-bom/delete?id=${id}`);
}

/** 查询产品 BOM 详情 */
export function getProductBom(id: number) {
  return requestClient.get<MesMdProductBomRespVO>(
    `/mes/md/product-bom/get?id=${id}`,
  );
}

/** 查询产品 BOM 分页 */
export function getProductBomPage(params: MesMdProductBomPageReqVO) {
  return requestClient.get<PageResult<MesMdProductBomRespVO>>(
    '/mes/md/product-bom/page',
    { params },
  );
}

/** 根据物料产品编号查询产品 BOM 列表 */
export function getProductBomListByItemId(itemId: number) {
  return requestClient.get<MesMdProductBomRespVO[]>(
    `/mes/md/product-bom/list-by-item-id?itemId=${itemId}`,
  );
}
