import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 生产工单 BOM 分页 Request VO */
export interface MesProWorkOrderBomPageReqVO extends PageParam {
  workOrderId: number; // 生产工单编号
}

/** MES 生产工单 BOM 新增/修改 Request VO */
export interface MesProWorkOrderBomSaveReqVO {
  id?: number; // 编号
  workOrderId: number; // 生产工单编号
  itemId: number; // BOM 物料编号
  quantity: number; // 预计使用量
  remark?: string; // 备注
}

/** MES 生产工单 BOM Response VO */
export interface MesProWorkOrderBomRespVO {
  id: number; // 编号
  workOrderId?: number; // 生产工单编号
  itemId?: number; // BOM 物料编号
  itemName?: string; // 物料名称
  itemCode?: string; // 物料编码
  itemSpecification?: string; // 规格型号
  unitMeasureId?: number; // 单位编号
  unitMeasureName?: string; // 单位名称
  quantity?: number; // 预计使用量
  remark?: string; // 备注
  itemOrProduct?: string; // 物料产品标识
  createTime: Date; // 创建时间
}

/** MES 工单物料需求 Response VO */
export interface MesProWorkOrderItemRespVO {
  itemId?: number; // 物料编号
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  itemSpecification?: string; // 规格型号
  unitMeasureName?: string; // 单位名称
  quantity?: number; // 需求数量
  itemOrProduct?: string; // 物料/产品标识
}

/** 查询工单 BOM 分页 */
export function getWorkOrderBomPage(params: MesProWorkOrderBomPageReqVO) {
  return requestClient.get<PageResult<MesProWorkOrderBomRespVO>>(
    '/mes/pro/work-order-bom/page',
    { params },
  );
}

/** 查询工单 BOM */
export function getWorkOrderBom(id: number) {
  return requestClient.get<MesProWorkOrderBomRespVO | null>(
    `/mes/pro/work-order-bom/get?id=${id}`,
  );
}

/** 新增工单 BOM */
export function createWorkOrderBom(data: MesProWorkOrderBomSaveReqVO) {
  return requestClient.post<number>('/mes/pro/work-order-bom/create', data);
}

/** 更新工单 BOM */
export function updateWorkOrderBom(data: MesProWorkOrderBomSaveReqVO) {
  return requestClient.put<boolean>('/mes/pro/work-order-bom/update', data);
}

/** 删除工单 BOM */
export function deleteWorkOrderBom(id: number) {
  return requestClient.delete<boolean>(
    `/mes/pro/work-order-bom/delete?id=${id}`,
  );
}

/** 查询工单物料需求列表 */
export function getWorkOrderBomItemListByWorkOrderId(workOrderId: number) {
  return requestClient.get<MesProWorkOrderItemRespVO[]>(
    `/mes/pro/work-order-bom/item-list-by-work-order-id?workOrderId=${workOrderId}`,
  );
}
