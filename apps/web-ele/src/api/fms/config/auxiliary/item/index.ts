import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** FMS 辅助核算项目分页 Request VO */
export interface FmsAuxiliaryItemPageReqVO extends PageParam {
  accountSetId: number; // 账套编号
  auxiliaryTypeId: number; // 辅助核算类别编号
  search?: string; // 关键词，匹配编码或名称
}

/** FMS 辅助核算项目新增/修改 Request VO */
export interface FmsAuxiliaryItemSaveReqVO {
  id?: number; // 编号
  accountSetId: number; // 账套编号
  auxiliaryTypeId: number; // 辅助核算类别编号
  code: string; // 编码
  name: string; // 名称
  remark?: string; // 备注
  specification?: string; // 规格
  unit?: string; // 单位
}

/** FMS 辅助核算项目 Response VO */
export interface FmsAuxiliaryItemRespVO {
  id: number; // 编号
  accountSetId: number; // 账套编号
  auxiliaryTypeId: number; // 辅助核算类别编号
  code: string; // 编码
  name: string; // 名称
  remark?: string; // 备注
  specification?: string; // 规格
  unit?: string; // 单位
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** FMS 辅助核算项目导入结果 Response VO */
export interface FmsAuxiliaryItemImportRespVO {
  totalCount: number; // 总数量
  successItemCodes: string[]; // 成功编码数组
  failureReasons: Record<string, string>; // 失败原因 Map
}

/** 查询辅助核算项目分页 */
export function getAuxiliaryItemPage(params: FmsAuxiliaryItemPageReqVO) {
  return requestClient.get<PageResult<FmsAuxiliaryItemRespVO>>(
    '/fms/config/auxiliary-item/page',
    { params },
  );
}

/** 查询辅助核算项目精简列表 */
export function getSimpleAuxiliaryItemList(
  accountSetId: number,
  auxiliaryTypeId: number,
  status?: number,
) {
  return requestClient.get<FmsAuxiliaryItemRespVO[]>(
    '/fms/config/auxiliary-item/simple-list',
    { params: { accountSetId, auxiliaryTypeId, status } },
  );
}

/** 新增辅助核算项目 */
export function createAuxiliaryItem(data: FmsAuxiliaryItemSaveReqVO) {
  return requestClient.post<number>('/fms/config/auxiliary-item/create', data);
}

/** 更新辅助核算项目 */
export function updateAuxiliaryItem(data: FmsAuxiliaryItemSaveReqVO) {
  return requestClient.put<boolean>('/fms/config/auxiliary-item/update', data);
}

/** 批量删除辅助核算项目 */
export function deleteAuxiliaryItemList(accountSetId: number, ids: number[]) {
  return requestClient.delete<boolean>(
    '/fms/config/auxiliary-item/delete-list',
    { params: { accountSetId, ids: ids.join(',') } },
  );
}

/** 更新辅助核算项目状态 */
export function updateAuxiliaryItemStatus(
  accountSetId: number,
  id: number,
  status: number,
) {
  return requestClient.put<boolean>(
    '/fms/config/auxiliary-item/update-status',
    { accountSetId, id, status },
  );
}

/** 导出辅助核算项目 Excel */
export function exportAuxiliaryItem(params: FmsAuxiliaryItemPageReqVO) {
  return requestClient.download('/fms/config/auxiliary-item/export-excel', {
    params,
  });
}

/** 下载辅助核算项目导入模板 */
export function getAuxiliaryItemImportTemplate(type: number) {
  return requestClient.download(
    '/fms/config/auxiliary-item/get-import-template',
    { params: { type } },
  );
}

/** 导入辅助核算项目 */
export function importAuxiliaryItem(
  accountSetId: number,
  auxiliaryTypeId: number,
  file: File,
) {
  return requestClient.upload<FmsAuxiliaryItemImportRespVO>(
    '/fms/config/auxiliary-item/import',
    { accountSetId, auxiliaryTypeId, file },
  );
}
