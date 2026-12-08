import { requestClient } from '#/api/request';

/** MES 工艺路线产品 BOM 新增/修改 Request VO */
export interface MesProRouteProductBomSaveReqVO {
  id?: number; // 编号
  routeId: number; // 工艺路线编号
  processId: number; // 工序编号
  productId: number; // 产品物料编号
  itemId: number; // BOM 物料编号
  quantity?: number; // 用料比例
  remark?: string; // 备注
}

/** MES 工艺路线产品 BOM Response VO */
export interface MesProRouteProductBomRespVO {
  id: number; // 编号
  routeId: number; // 工艺路线编号
  processId: number; // 工序编号
  productId: number; // 产品物料编号
  itemId: number; // BOM 物料编号
  itemCode?: string; // BOM 物料编码
  itemName?: string; // BOM 物料名称
  specification?: string; // 规格型号
  unitName?: string; // 单位名称
  quantity?: number; // 用料比例
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 查询工艺路线产品 BOM 列表 */
export function getRouteProductBomList(params: {
  processId?: number;
  productId?: number;
  routeId: number;
}) {
  return requestClient.get<MesProRouteProductBomRespVO[]>(
    '/mes/pro/route-product-bom/list',
    { params },
  );
}

/** 查询工艺路线产品 BOM 详情 */
export function getRouteProductBom(id: number) {
  return requestClient.get<MesProRouteProductBomRespVO>(
    `/mes/pro/route-product-bom/get?id=${id}`,
  );
}

/** 新增工艺路线产品 BOM */
export function createRouteProductBom(data: MesProRouteProductBomSaveReqVO) {
  return requestClient.post<number>('/mes/pro/route-product-bom/create', data);
}

/** 修改工艺路线产品 BOM */
export function updateRouteProductBom(data: MesProRouteProductBomSaveReqVO) {
  return requestClient.put<boolean>('/mes/pro/route-product-bom/update', data);
}

/** 删除工艺路线产品 BOM */
export function deleteRouteProductBom(id: number) {
  return requestClient.delete<boolean>(
    `/mes/pro/route-product-bom/delete?id=${id}`,
  );
}
