import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** MES 条码配置分页 Request VO */
export interface MesWmBarcodeConfigPageReqVO extends PageParam {
  format?: number; // 条码格式
  bizType?: number; // 业务类型
  autoGenerateFlag?: boolean; // 是否自动生成
  status?: number; // 状态
  createTime?: string[]; // 创建时间
}

/** MES 条码配置新增/修改 Request VO */
export interface MesWmBarcodeConfigSaveReqVO {
  id?: number; // 编号
  format: number; // 条码格式
  bizType: number; // 业务类型
  contentFormat: string; // 内容格式模板
  contentExample?: string; // 内容样例
  autoGenerateFlag: boolean; // 是否自动生成
  defaultTemplate?: string; // 默认打印模板（打印模板编码，留空使用原条码打印）
  status?: number; // 状态
  remark?: string; // 备注
}

/** MES 条码配置 Response VO */
export interface MesWmBarcodeConfigRespVO {
  id: number; // 编号
  format: number; // 条码格式
  bizType: number; // 业务类型
  contentFormat: string; // 内容格式模板
  contentExample?: string; // 内容样例
  autoGenerateFlag: boolean; // 是否自动生成
  defaultTemplate?: string; // 默认打印模板
  status: number; // 状态
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询条码配置分页 */
export function getBarcodeConfigPage(params: MesWmBarcodeConfigPageReqVO) {
  return requestClient.get<PageResult<MesWmBarcodeConfigRespVO>>(
    '/mes/wm/barcode-config/page',
    { params },
  );
}

/** 查询条码配置详情 */
export function getBarcodeConfig(id: number) {
  return requestClient.get<MesWmBarcodeConfigRespVO>(
    `/mes/wm/barcode-config/get?id=${id}`,
  );
}

/** 新增条码配置 */
export function createBarcodeConfig(data: MesWmBarcodeConfigSaveReqVO) {
  return requestClient.post<number>('/mes/wm/barcode-config/create', data);
}

/** 修改条码配置 */
export function updateBarcodeConfig(data: MesWmBarcodeConfigSaveReqVO) {
  return requestClient.put<boolean>('/mes/wm/barcode-config/update', data);
}

/** 删除条码配置 */
export function deleteBarcodeConfig(id: number) {
  return requestClient.delete<boolean>(
    `/mes/wm/barcode-config/delete?id=${id}`,
  );
}
