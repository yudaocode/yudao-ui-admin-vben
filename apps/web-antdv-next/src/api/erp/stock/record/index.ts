import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** ERP 产品库存明细分页 Request VO */
export interface ErpStockRecordPageReqVO extends PageParam {
  productId?: number; // 产品编号
  warehouseId?: number; // 仓库编号
  bizType?: number; // 业务类型，参见 ErpStockRecordBizTypeEnum 枚举
  bizNo?: string; // 业务单号
  createTime?: string[]; // 创建时间
}

/** ERP 产品库存明细 Response VO */
export interface ErpStockRecordRespVO {
  id: number; // 编号
  productId: number; // 产品编号
  warehouseId: number; // 仓库编号
  count: number; // 出入库数量
  totalCount: number; // 总库存量
  bizType: number; // 业务类型，参见 ErpStockRecordBizTypeEnum 枚举
  bizId: number; // 业务编号
  bizItemId: number; // 业务项编号
  bizNo: string; // 业务单号
  createTime: Date; // 创建时间
  creator: string; // 创建人
  productName: string; // 产品名称
  categoryName: string; // 产品分类
  unitName: string; // 单位
  warehouseName: string; // 仓库名称
  creatorName: string; // 创建人
}

/** 查询产品库存明细分页 */
export function getStockRecordPage(params: ErpStockRecordPageReqVO) {
  return requestClient.get<PageResult<ErpStockRecordRespVO>>(
    '/erp/stock-record/page',
    { params },
  );
}

/** 导出产品库存明细 Excel */
export function exportStockRecord(params: ErpStockRecordPageReqVO) {
  return requestClient.download('/erp/stock-record/export-excel', { params });
}
