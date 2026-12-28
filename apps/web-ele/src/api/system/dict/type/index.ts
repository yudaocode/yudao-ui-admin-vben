import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 字典类型分页 Request VO */
export interface DictTypePageReqVO extends PageParam {
  name?: string; // 字典类型名称，模糊匹配
  type?: string; // 字典类型，模糊匹配
  status?: number; // 展示状态，参见 CommonStatusEnum 枚举类
  createTime?: string[]; // 创建时间
}

/** 字典类型创建/修改 Request VO */
export interface DictTypeSaveReqVO {
  id?: number; // 字典类型编号
  name: string; // 字典名称
  type: string; // 字典类型
  status: number; // 状态，参见 CommonStatusEnum 枚举类
  remark?: string; // 备注
}

/** 字典类型信息 Response VO */
export interface DictTypeRespVO {
  id: number; // 字典类型编号
  name: string; // 字典名称
  type: string; // 字典类型
  status: number; // 状态，参见 CommonStatusEnum 枚举类
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 字典类型精简信息 Response VO */
export interface DictTypeSimpleRespVO {
  id: number; // 字典类型编号
  name: string; // 字典类型名称
  type: string; // 字典类型
  status: number; // 状态，参见 CommonStatusEnum 枚举类
}

/** 查询字典类型精简列表 */
export function getSimpleDictTypeList() {
  return requestClient.get<DictTypeSimpleRespVO[]>(
    '/system/dict-type/simple-list',
  );
}

/** 查询字典类型分页 */
export function getDictTypePage(params: DictTypePageReqVO) {
  return requestClient.get<PageResult<DictTypeRespVO>>(
    '/system/dict-type/page',
    { params },
  );
}

/** 查询字典类型 */
export function getDictType(id: number) {
  return requestClient.get<DictTypeRespVO>(`/system/dict-type/get?id=${id}`);
}

/** 新增字典类型 */
export function createDictType(data: DictTypeSaveReqVO) {
  return requestClient.post<number>('/system/dict-type/create', data);
}

/** 更新字典类型 */
export function updateDictType(data: DictTypeSaveReqVO) {
  return requestClient.put<boolean>('/system/dict-type/update', data);
}

/** 删除字典类型 */
export function deleteDictType(id: number) {
  return requestClient.delete<boolean>(`/system/dict-type/delete?id=${id}`);
}

/** 批量删除字典类型 */
export function deleteDictTypeList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/dict-type/delete-list?ids=${ids.join(',')}`,
  );
}

/** 导出字典类型 Excel */
export function exportDictType(params: DictTypePageReqVO) {
  return requestClient.download('/system/dict-type/export-excel', { params });
}
