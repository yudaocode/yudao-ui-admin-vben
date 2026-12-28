import { requestClient } from '#/api/request';

/** MES 外协发料单明细新增/修改 Request VO */
export interface MesWmOutsourceIssueDetailSaveReqVO {
  id?: number; // 明细ID
  lineId: number; // 行ID
  issueId: number; // 发料单ID
  itemId: number; // 物料ID
  materialStockId?: number; // 库存ID
  quantity: number; // 数量
  batchId?: number; // 批次ID
  warehouseId?: number; // 仓库ID
  locationId?: number; // 库区ID
  areaId?: number; // 库位ID
  remark?: string; // 备注
}

/** MES 外协发料单明细 Response VO */
export interface MesWmOutsourceIssueDetailRespVO {
  id: number; // 明细ID
  lineId: number; // 行ID
  issueId: number; // 发料单ID
  itemId: number; // 物料ID
  itemCode?: string; // 物料编码
  itemName?: string; // 物料名称
  specification?: string; // 规格型号
  unitMeasureName?: string; // 计量单位名称
  quantity?: number; // 数量
  materialStockId?: number; // 库存ID
  batchId?: number; // 批次ID
  batchCode?: string; // 批次编码
  warehouseId?: number; // 仓库ID
  warehouseName?: string; // 仓库名称
  locationId?: number; // 库区ID
  locationName?: string; // 库区名称
  areaId?: number; // 库位ID
  areaName?: string; // 库位名称
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询外协发料单明细列表（按行编号） */
export function getOutsourceIssueDetailListByLineId(lineId: number) {
  return requestClient.get<MesWmOutsourceIssueDetailRespVO[]>(
    '/mes/wm/outsource-issue-detail/list-by-line',
    { params: { lineId } },
  );
}

/** 查询外协发料单明细 */
export function getOutsourceIssueDetail(id: number) {
  return requestClient.get<MesWmOutsourceIssueDetailRespVO | null>(
    `/mes/wm/outsource-issue-detail/get?id=${id}`,
  );
}

/** 新增外协发料单明细 */
export function createOutsourceIssueDetail(
  data: MesWmOutsourceIssueDetailSaveReqVO,
) {
  return requestClient.post<number>(
    '/mes/wm/outsource-issue-detail/create',
    data,
  );
}

/** 更新外协发料单明细 */
export function updateOutsourceIssueDetail(
  data: MesWmOutsourceIssueDetailSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/mes/wm/outsource-issue-detail/update',
    data,
  );
}

/** 删除外协发料单明细 */
export function deleteOutsourceIssueDetail(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/outsource-issue-detail/delete?id=${id}`,
  );
}
