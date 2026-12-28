import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 采购入库分页 Request VO */
export interface ErpPurchaseInPageReqVO extends PageParam {
  no?: string; // 采购单编号
  supplierId?: number; // 供应商编号
  inTime?: string[]; // 入库时间
  remark?: string; // 备注
  status?: number; // 入库状态，参见 ErpAuditStatus 枚举
  creator?: string; // 创建者
  productId?: number; // 产品编号
  warehouseId?: number; // 仓库编号
  accountId?: number; // 结算账号编号
  paymentStatus?: number; // 付款状态
  paymentEnable?: boolean; // 是否可付款
  orderNo?: string; // 采购单号
}

/** ERP 采购入库 Response VO */
export interface ErpPurchaseInRespVO {
  id: number; // 编号
  no: string; // 入库单编号
  status: number; // 入库状态，参见 ErpAuditStatus 枚举
  supplierId: number; // 供应商编号
  supplierName?: string; // 供应商名称
  accountId: number; // 结算账户编号
  inTime: Date; // 入库时间
  orderId: number; // 采购订单编号
  orderNo: string; // 采购订单号
  totalCount: number; // 合计数量
  totalPrice: number; // 最终合计价格
  paymentPrice: number; // 已付款金额，单位：元
  totalProductPrice: number; // 合计产品价格，单位：元
  totalTaxPrice: number; // 合计税额，单位：元
  discountPercent: number; // 优惠率，百分比
  discountPrice: number; // 优惠金额，单位：元
  otherPrice: number; // 定金金额，单位：元
  fileUrl?: string; // 附件地址
  remark?: string; // 备注
  creator?: string; // 创建人
  creatorName?: string; // 创建人名称
  createTime: Date; // 创建时间
  items: ErpPurchaseInItemRespVO[]; // 入库项列表
  productNames: string; // 产品信息
}

/** ERP 采购入库项 Response VO */
export interface ErpPurchaseInItemRespVO {
  id: number; // 入库项编号
  orderItemId: number; // 采购订单项编号
  warehouseId: number; // 仓库编号
  productId: number; // 产品编号
  productUnitId: number; // 产品单位单位
  productPrice?: number; // 产品单价
  count: number; // 产品数量
  taxPercent?: number; // 税率，百分比
  taxPrice?: number; // 税额，单位：元
  remark?: string; // 备注
  productName: string; // 产品名称
  productBarCode: string; // 产品条码
  productUnitName: string; // 产品单位名称
  stockCount: number; // 库存数量
}

/** ERP 采购入库新增/修改 Request VO */
export interface ErpPurchaseInSaveReqVO {
  id?: number; // 编号
  accountId?: number; // 结算账户编号
  inTime: Date; // 入库时间
  orderId: number; // 采购订单编号
  discountPercent?: number; // 优惠率，百分比
  otherPrice?: number; // 其它金额，单位：元
  fileUrl?: string; // 附件地址
  remark?: string; // 备注
  items?: ErpPurchaseInItemSaveReqVO[]; // 入库清单列表
}

/** ERP 采购入库项新增/修改 Request VO */
export interface ErpPurchaseInItemSaveReqVO {
  id?: number; // 入库项编号
  orderItemId: number; // 采购订单项编号
  warehouseId: number; // 仓库编号
  productId: number; // 产品编号
  productUnitId: number; // 产品单位单位
  productPrice?: number; // 产品单价
  count: number; // 产品数量
  taxPercent?: number; // 税率，百分比
  remark?: string; // 备注
}

/** 查询采购入库分页 */
export function getPurchaseInPage(params: ErpPurchaseInPageReqVO) {
  return requestClient.get<PageResult<ErpPurchaseInRespVO>>(
    '/erp/purchase-in/page',
    {
      params,
    },
  );
}

/** 查询采购入库 */
export function getPurchaseIn(id: number) {
  return requestClient.get<ErpPurchaseInRespVO | null>(
    `/erp/purchase-in/get?id=${id}`,
  );
}

/** 新增采购入库 */
export function createPurchaseIn(data: ErpPurchaseInSaveReqVO) {
  return requestClient.post<number>('/erp/purchase-in/create', data);
}

/** 更新采购入库 */
export function updatePurchaseIn(data: ErpPurchaseInSaveReqVO) {
  return requestClient.put<boolean>('/erp/purchase-in/update', data);
}

/** 更新采购入库的状态 */
export function updatePurchaseInStatus(id: number, status: number) {
  return requestClient.put<boolean>('/erp/purchase-in/update-status', null, {
    params: {
      id,
      status,
    },
  });
}

/** 批量删除采购入库 */
export function deletePurchaseIn(ids: number[]) {
  return requestClient.delete<boolean>('/erp/purchase-in/delete', {
    params: {
      ids: ids.join(','),
    },
  });
}

/** 导出采购入库 Excel */
export function exportPurchaseIn(params: ErpPurchaseInPageReqVO) {
  return requestClient.download('/erp/purchase-in/export-excel', {
    params,
  });
}
