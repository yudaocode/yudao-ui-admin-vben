import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 销售订单分页 Request VO */
export interface ErpSaleOrderPageReqVO extends PageParam {
  no?: string; // 销售单编号
  customerId?: number; // 客户编号
  orderTime?: string[]; // 下单时间
  remark?: string; // 备注
  status?: number; // 销售状态，参见 ErpAuditStatus 枚举
  creator?: string; // 创建者
  productId?: number; // 产品编号
  outStatus?: number; // 出库状态
  returnStatus?: number; // 退货状态
  outEnable?: boolean; // 是否可出库
  returnEnable?: boolean; // 是否可退货
}

/** ERP 销售订单 Response VO */
export interface ErpSaleOrderRespVO {
  id: number; // 编号
  no: string; // 销售单编号
  status: number; // 销售状态，参见 ErpAuditStatus 枚举
  customerId: number; // 客户编号
  customerName?: string; // 客户名称
  accountId: number; // 结算账户编号
  saleUserId?: number; // 销售员编号
  orderTime: Date; // 下单时间
  totalCount: number; // 合计数量
  totalPrice: number; // 最终合计价格
  totalProductPrice: number; // 合计产品价格，单位：元
  totalTaxPrice: number; // 合计税额，单位：元
  discountPercent: number; // 优惠率，百分比
  discountPrice: number; // 优惠金额，单位：元
  depositPrice: number; // 定金金额，单位：元
  fileUrl?: string; // 附件地址
  remark?: string; // 备注
  creator?: string; // 创建人
  creatorName?: string; // 创建人名称
  createTime: Date; // 创建时间
  items: ErpSaleOrderItemRespVO[]; // 订单项列表
  productNames: string; // 产品信息
  outCount: number; // 销售出库数量
  returnCount: number; // 销售退货数量
}

/** ERP 销售订单项 Response VO */
export interface ErpSaleOrderItemRespVO {
  id: number; // 订单项编号
  productId: number; // 产品编号
  productUnitId: number; // 产品单位单位
  productPrice?: number; // 产品单价
  count: number; // 产品数量
  taxPercent?: number; // 税率，百分比
  taxPrice?: number; // 税额，单位：元
  remark?: string; // 备注
  outCount: number; // 销售出库数量
  returnCount: number; // 销售退货数量
  productName: string; // 产品名称
  productBarCode: string; // 产品条码
  productUnitName: string; // 产品单位名称
  stockCount: number; // 库存数量
}

/** ERP 销售订单新增/修改 Request VO */
export interface ErpSaleOrderSaveReqVO {
  id?: number; // 编号
  customerId: number; // 客户编号
  orderTime: Date; // 下单时间
  saleUserId?: number; // 销售员编号
  accountId?: number; // 结算账户编号
  discountPercent?: number; // 优惠率，百分比
  depositPrice?: number; // 定金金额，单位：元
  fileUrl?: string; // 附件地址
  remark?: string; // 备注
  items?: ErpSaleOrderItemSaveReqVO[]; // 订单清单列表
}

/** ERP 销售订单项新增/修改 Request VO */
export interface ErpSaleOrderItemSaveReqVO {
  id?: number; // 订单项编号
  productId: number; // 产品编号
  productUnitId: number; // 产品单位单位
  productPrice?: number; // 产品单价
  count: number; // 产品数量
  taxPercent?: number; // 税率，百分比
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
  taxPercent?: number; // 税率
  totalProductPrice?: number; // 产品金额
  taxPrice?: number; // 税额
  totalPrice?: number; // 总金额
}

/** ERP 通用导入 Response VO：明细导入时 createNames 为成功解析的行 */
export interface ErpImportRespVO {
  createNames: string[]; // 创建成功的名称数组
  updateNames: string[]; // 更新成功的名称数组
  failureNames: Record<string, string>; // 导入失败集合，key 为名称，value 为失败原因
  rows: ErpProductItemImportRespVO[]; // 解析出的明细行，用于回填表单明细
}

/** 查询销售订单分页 */
export function getSaleOrderPage(params: ErpSaleOrderPageReqVO) {
  return requestClient.get<PageResult<ErpSaleOrderRespVO>>(
    '/erp/sale-order/page',
    { params },
  );
}

/** 查询销售订单 */
export function getSaleOrder(id: number) {
  return requestClient.get<ErpSaleOrderRespVO | null>(
    `/erp/sale-order/get?id=${id}`,
  );
}

/** 新增销售订单 */
export function createSaleOrder(data: ErpSaleOrderSaveReqVO) {
  return requestClient.post<number>('/erp/sale-order/create', data);
}

/** 更新销售订单 */
export function updateSaleOrder(data: ErpSaleOrderSaveReqVO) {
  return requestClient.put<boolean>('/erp/sale-order/update', data);
}

/** 更新销售订单的状态 */
export function updateSaleOrderStatus(id: number, status: number) {
  return requestClient.put<boolean>('/erp/sale-order/update-status', null, {
    params: { id, status },
  });
}

/** 批量删除销售订单 */
export function deleteSaleOrder(ids: number[]) {
  return requestClient.delete<boolean>('/erp/sale-order/delete', {
    params: { ids: ids.join(',') },
  });
}

/** 导出销售订单 Excel */
export function exportSaleOrder(params: ErpSaleOrderPageReqVO) {
  return requestClient.download('/erp/sale-order/export-excel', { params });
}

/** 下载销售订单明细导入模板 */
export function importSaleOrderItemTemplate() {
  return requestClient.download('/erp/sale-order/get-import-template');
}

/** 导入销售订单明细 */
export function importSaleOrderItem(file: File) {
  return requestClient.upload<ErpImportRespVO>('/erp/sale-order/import', {
    file,
  });
}
