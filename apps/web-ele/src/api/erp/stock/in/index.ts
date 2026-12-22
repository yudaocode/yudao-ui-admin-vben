import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 其它入库单分页 Request VO */
export interface ErpStockInPageReqVO extends PageParam {
  no?: string; // 入库单号
  supplierId?: number; // 供应商编号
  inTime?: string[]; // 入库时间
  status?: number; // 状态，参见 ErpAuditStatus 枚举
  remark?: string; // 备注
  creator?: string; // 创建者
  productId?: number; // 产品编号
  warehouseId?: number; // 仓库编号
}

/** ERP 其它入库单 Response VO */
export interface ErpStockInRespVO {
  id: number; // 入库编号
  no: string; // 入库单号
  supplierId?: number; // 供应商编号
  supplierName?: string; // 供应商名称
  inTime: Date; // 入库时间
  totalCount: number; // 合计数量
  totalPrice: number; // 合计金额，单位：元
  status: number; // 状态，参见 ErpAuditStatus 枚举
  remark?: string; // 备注
  fileUrl?: string; // 附件 URL
  creator?: string; // 创建人
  creatorName?: string; // 创建人名称
  createTime: Date; // 创建时间
  items: ErpStockInItemRespVO[]; // 入库项列表
  productNames: string; // 产品信息
}

/** ERP 其它入库单项 Response VO */
export interface ErpStockInItemRespVO {
  id: number; // 入库项编号
  warehouseId: number; // 仓库编号
  productId: number; // 产品编号
  productPrice: number; // 产品单价
  count: number; // 产品数量
  remark?: string; // 备注
  productName: string; // 产品名称
  productBarCode: string; // 产品条码
  productUnitName: string; // 产品单位名称
  stockCount: number; // 库存数量
}

/** ERP 其它入库单新增/修改 Request VO */
export interface ErpStockInSaveReqVO {
  id?: number; // 入库编号
  supplierId?: number; // 供应商编号
  inTime: Date; // 入库时间
  remark?: string; // 备注
  fileUrl?: string; // 附件 URL
  items: ErpStockInItemSaveReqVO[]; // 入库项列表
}

/** ERP 其它入库单项新增/修改 Request VO */
export interface ErpStockInItemSaveReqVO {
  id?: number; // 入库项编号
  warehouseId: number; // 仓库编号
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
  warehouseId: number; // 仓库编号
  warehouseName: string; // 仓库名称
  totalPrice?: number; // 总金额
}

/** ERP 通用导入 Response VO：明细导入时 createNames 为成功解析的行 */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
  rows: ErpProductItemImportRespVO[]; // 解析出的明细行，用于回填表单明细
}

/** 查询其它入库单分页 */
export function getStockInPage(params: ErpStockInPageReqVO) {
  return requestClient.get<PageResult<ErpStockInRespVO>>('/erp/stock-in/page', {
    params,
  });
}

/** 查询其它入库单 */
export function getStockIn(id: number) {
  return requestClient.get<ErpStockInRespVO | null>(
    `/erp/stock-in/get?id=${id}`,
  );
}

/** 新增其它入库单 */
export function createStockIn(data: ErpStockInSaveReqVO) {
  return requestClient.post<number>('/erp/stock-in/create', data);
}

/** 更新其它入库单 */
export function updateStockIn(data: ErpStockInSaveReqVO) {
  return requestClient.put<boolean>('/erp/stock-in/update', data);
}

/** 更新其它入库单的状态 */
export function updateStockInStatus(id: number, status: number) {
  return requestClient.put<boolean>('/erp/stock-in/update-status', null, {
    params: { id, status },
  });
}

/** 批量删除其它入库单 */
export function deleteStockIn(ids: number[]) {
  return requestClient.delete<boolean>('/erp/stock-in/delete', {
    params: {
      ids: ids.join(','),
    },
  });
}

/** 导出其它入库单 Excel */
export function exportStockIn(params: ErpStockInPageReqVO) {
  return requestClient.download('/erp/stock-in/export-excel', {
    params,
  });
}

/** 下载其它入库单明细导入模板 */
export function importStockInItemTemplate() {
  return requestClient.download('/erp/stock-in/get-import-template');
}

/** 导入其它入库单明细 */
export function importStockInItem(file: File) {
  return requestClient.upload<ErpImportRespVO>('/erp/stock-in/import', {
    file,
  });
}
