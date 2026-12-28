import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 库存调拨单分页 Request VO */
export interface ErpStockMovePageReqVO extends PageParam {
  no?: string; // 调拨单号
  moveTime?: string[]; // 调拨时间
  status?: number; // 状态，参见 ErpAuditStatus 枚举
  remark?: string; // 备注
  creator?: string; // 创建者
  productId?: number; // 产品编号
  fromWarehouseId?: number; // 调出仓库编号
}

/** ERP 库存调拨单 Response VO */
export interface ErpStockMoveRespVO {
  id: number; // 调拨编号
  no: string; // 调拨单号
  moveTime: Date; // 调拨时间
  totalCount: number; // 合计数量
  totalPrice: number; // 合计金额，单位：元
  status: number; // 状态，参见 ErpAuditStatus 枚举
  remark?: string; // 备注
  fileUrl?: string; // 附件 URL
  creator?: string; // 创建人
  creatorName?: string; // 创建人名称
  createTime: Date; // 创建时间
  items: ErpStockMoveItemRespVO[]; // 调拨项列表
  productNames: string; // 产品信息
}

/** ERP 库存调拨单项 Response VO */
export interface ErpStockMoveItemRespVO {
  id: number; // 调拨项编号
  fromWarehouseId: number; // 调出仓库编号
  toWarehouseId: number; // 调入仓库编号
  productId: number; // 产品编号
  productPrice: number; // 产品单价
  count: number; // 产品数量
  remark?: string; // 备注
  productName: string; // 产品名称
  productBarCode: string; // 产品条码
  productUnitName: string; // 产品单位名称
  stockCount: number; // 库存数量
}

/** ERP 库存调拨单新增/修改 Request VO */
export interface ErpStockMoveSaveReqVO {
  id?: number; // 调拨编号
  customerId?: number; // 客户编号
  moveTime: Date; // 调拨时间
  remark?: string; // 备注
  fileUrl?: string; // 附件 URL
  items: ErpStockMoveItemSaveReqVO[]; // 调拨项列表
}

/** ERP 库存调拨单项新增/修改 Request VO */
export interface ErpStockMoveItemSaveReqVO {
  id?: number; // 调拨项编号
  fromWarehouseId: number; // 调出仓库编号
  toWarehouseId: number; // 调入仓库编号
  productId: number; // 产品编号
  productPrice?: number; // 产品单价
  count: number; // 产品数量
  remark?: string; // 备注
}

/** ERP 单据产品明细导入结果 VO */
export interface ErpProductItemImportRespVO {
  productId: number; // 产品编号
  productUnitId: number; // 产品单位编号
  productUnitName?: string; // 产品单位名称
  productBarCode: string; // 产品条码
  productPrice?: number; // 产品单价，Excel 未填时取产品采购价
  stockCount: number; // 库存数量
  count: number; // 数量
  remark?: string; // 备注
  fromWarehouseId: number; // 调出仓库编号
  fromWarehouseName: string; // 调出仓库名称
  toWarehouseId: number; // 调入仓库编号
  toWarehouseName: string; // 调入仓库名称
  totalPrice?: number; // 总金额
}

/** ERP 通用导入 Response VO：明细导入时 createNames 为成功解析的行 */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
  rows: ErpProductItemImportRespVO[]; // 解析出的明细行，用于回填表单明细
}

/** 查询库存调拨单分页 */
export function getStockMovePage(params: ErpStockMovePageReqVO) {
  return requestClient.get<PageResult<ErpStockMoveRespVO>>(
    '/erp/stock-move/page',
    {
      params,
    },
  );
}

/** 查询库存调拨单 */
export function getStockMove(id: number) {
  return requestClient.get<ErpStockMoveRespVO | null>(
    `/erp/stock-move/get?id=${id}`,
  );
}

/** 新增库存调拨单 */
export function createStockMove(data: ErpStockMoveSaveReqVO) {
  return requestClient.post<number>('/erp/stock-move/create', data);
}

/** 更新库存调拨单 */
export function updateStockMove(data: ErpStockMoveSaveReqVO) {
  return requestClient.put<boolean>('/erp/stock-move/update', data);
}

/** 更新库存调拨单的状态 */
export function updateStockMoveStatus(id: number, status: number) {
  return requestClient.put<boolean>('/erp/stock-move/update-status', null, {
    params: { id, status },
  });
}

/** 批量删除库存调拨单 */
export function deleteStockMove(ids: number[]) {
  return requestClient.delete<boolean>('/erp/stock-move/delete', {
    params: {
      ids: ids.join(','),
    },
  });
}

/** 导出库存调拨单 Excel */
export function exportStockMove(params: ErpStockMovePageReqVO) {
  return requestClient.download('/erp/stock-move/export-excel', { params });
}

/** 下载库存调拨单明细导入模板 */
export function importStockMoveItemTemplate() {
  return requestClient.download('/erp/stock-move/get-import-template');
}

/** 导入库存调拨单明细 */
export function importStockMoveItem(file: File) {
  return requestClient.upload<ErpImportRespVO>('/erp/stock-move/import', {
    file,
  });
}
