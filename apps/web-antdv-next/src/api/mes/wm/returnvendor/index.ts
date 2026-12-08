import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 供应商退货单分页 Request VO */
export interface MesWmReturnVendorPageReqVO extends PageParam {
  code?: string; // 退货单编号
  name?: string; // 退货单名称
  purchaseOrderCode?: string; // 采购订单编号
  vendorId?: number; // 供应商 ID
}

/** MES 供应商退货单新增/修改 Request VO */
export interface MesWmReturnVendorSaveReqVO {
  id?: number; // 编号
  code: string; // 退货单编号
  name: string; // 退货单名称
  purchaseOrderCode?: string; // 采购订单编号
  vendorId: number; // 供应商 ID
  returnDate: number; // 退货日期
  returnReason?: string; // 退货原因
  transportCode?: string; // 物流单号
  transportTelephone?: string; // 物流联系电话
  remark?: string; // 备注
}

/** MES 供应商退货单 Response VO */
export interface MesWmReturnVendorRespVO {
  id: number; // 编号
  code: string; // 退货单编号
  name: string; // 退货单名称
  purchaseOrderCode?: string; // 采购订单编号
  vendorId: number; // 供应商 ID
  vendorCode?: string; // 供应商编码
  vendorName?: string; // 供应商名称
  vendorNickname?: string; // 供应商简称
  returnDate?: number; // 退货日期
  returnReason?: string; // 退货原因
  transportCode?: string; // 物流单号
  transportTelephone?: string; // 物流联系电话
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询供应商退货单分页 */
export function getReturnVendorPage(params: MesWmReturnVendorPageReqVO) {
  return requestClient.get<PageResult<MesWmReturnVendorRespVO>>(
    '/mes/wm/return-vendor/page',
    { params },
  );
}

/** 查询供应商退货单详情 */
export function getReturnVendor(id: number) {
  return requestClient.get<MesWmReturnVendorRespVO>(
    `/mes/wm/return-vendor/get?id=${id}`,
  );
}

/** 新增供应商退货单 */
export function createReturnVendor(data: MesWmReturnVendorSaveReqVO) {
  return requestClient.post<number>('/mes/wm/return-vendor/create', data);
}

/** 修改供应商退货单 */
export function updateReturnVendor(data: MesWmReturnVendorSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/return-vendor/update', data);
}

/** 删除供应商退货单 */
export function deleteReturnVendor(id: number) {
  return requestClient.delete<boolean>(`/mes/wm/return-vendor/delete?id=${id}`);
}

/** 提交供应商退货单 */
export function submitReturnVendor(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-vendor/submit?id=${id}`);
}

/** 执行拣货 */
export function stockReturnVendor(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-vendor/stock?id=${id}`);
}

/** 完成供应商退货单 */
export function finishReturnVendor(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-vendor/finish?id=${id}`);
}

/** 取消供应商退货单 */
export function cancelReturnVendor(id: number) {
  return requestClient.put<boolean>(`/mes/wm/return-vendor/cancel?id=${id}`);
}

/** 校验供应商退货单拣货数量是否与退货数量一致 */
export function checkReturnVendorQuantity(id: number) {
  return requestClient.get<boolean>(
    `/mes/wm/return-vendor/check-quantity?id=${id}`,
  );
}

/** 导出供应商退货单 */
export function exportReturnVendor(params: MesWmReturnVendorPageReqVO) {
  return requestClient.download('/mes/wm/return-vendor/export-excel', {
    params,
  });
}
