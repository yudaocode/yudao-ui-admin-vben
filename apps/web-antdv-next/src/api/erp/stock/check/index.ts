import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 库存盘点单分页 Request VO */
export interface ErpStockCheckPageReqVO extends PageParam {
  no?: string; // 盘点单号
  warehouseId?: number; // 仓库编号
  checkTime?: string[]; // 盘点时间
  status?: number; // 状态，参见 ErpAuditStatus 枚举
  remark?: string; // 备注
  creator?: string; // 创建者
  productId?: number; // 产品编号
}

/** ERP 库存盘点单 Response VO */
export interface ErpStockCheckRespVO {
  id: number; // 盘点编号
  no: string; // 盘点单号
  checkTime: Date; // 盘点时间
  totalCount: number; // 合计数量
  totalPrice: number; // 合计金额，单位：元
  status: number; // 状态，参见 ErpAuditStatus 枚举
  remark?: string; // 备注
  fileUrl?: string; // 附件 URL
  creator?: string; // 创建人
  creatorName?: string; // 创建人名称
  createTime: Date; // 创建时间
  items: ErpStockCheckItemRespVO[]; // 盘点项列表
  productNames: string; // 产品信息
}

/** ERP 库存盘点单项 Response VO */
export interface ErpStockCheckItemRespVO {
  id: number; // 盘点项编号
  warehouseId: number; // 仓库编号
  productId: number; // 产品编号
  productPrice: number; // 产品单价
  stockCount: number; // 账面数量（当前库存）
  actualCount: number; // 实际数量（实际库存）
  count: number; // 盈亏数量
  remark?: string; // 备注
  productName: string; // 产品名称
  productBarCode: string; // 产品条码
  productUnitName: string; // 产品单位名称
}

/** ERP 库存盘点单新增/修改 Request VO */
export interface ErpStockCheckSaveReqVO {
  id?: number; // 盘点编号
  checkTime: Date; // 盘点时间
  remark?: string; // 备注
  fileUrl?: string; // 附件 URL
  items: ErpStockCheckItemSaveReqVO[]; // 盘点项列表
}

/** ERP 库存盘点单项新增/修改 Request VO */
export interface ErpStockCheckItemSaveReqVO {
  id?: number; // 盘点项编号
  warehouseId: number; // 仓库编号
  productId: number; // 产品编号
  productPrice?: number; // 产品单价
  stockCount: number; // 账面数量（当前库存）
  actualCount: number; // 实际数量（实际库存）
  count: number; // 盈亏数量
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
  count: number; // 盈亏数量，等于实盘数量减账面库存
  actualCount: number; // 实盘数量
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

/** 查询库存盘点单分页 */
export function getStockCheckPage(params: ErpStockCheckPageReqVO) {
  return requestClient.get<PageResult<ErpStockCheckRespVO>>(
    '/erp/stock-check/page',
    {
      params,
    },
  );
}

/** 查询库存盘点单 */
export function getStockCheck(id: number) {
  return requestClient.get<ErpStockCheckRespVO | null>(
    `/erp/stock-check/get?id=${id}`,
  );
}

/** 新增库存盘点单 */
export function createStockCheck(data: ErpStockCheckSaveReqVO) {
  return requestClient.post<number>('/erp/stock-check/create', data);
}

/** 更新库存盘点单 */
export function updateStockCheck(data: ErpStockCheckSaveReqVO) {
  return requestClient.put<boolean>('/erp/stock-check/update', data);
}

/** 更新库存盘点单的状态 */
export function updateStockCheckStatus(id: number, status: number) {
  return requestClient.put<boolean>('/erp/stock-check/update-status', null, {
    params: { id, status },
  });
}

/** 批量删除库存盘点单 */
export function deleteStockCheck(ids: number[]) {
  return requestClient.delete<boolean>('/erp/stock-check/delete', {
    params: {
      ids: ids.join(','),
    },
  });
}

/** 导出库存盘点单 Excel */
export function exportStockCheck(params: ErpStockCheckPageReqVO) {
  return requestClient.download('/erp/stock-check/export-excel', {
    params,
  });
}

/** 下载库存盘点单明细导入模板 */
export function importStockCheckItemTemplate() {
  return requestClient.download('/erp/stock-check/get-import-template');
}

/** 导入库存盘点单明细 */
export function importStockCheckItem(file: File) {
  return requestClient.upload<ErpImportRespVO>('/erp/stock-check/import', {
    file,
  });
}
