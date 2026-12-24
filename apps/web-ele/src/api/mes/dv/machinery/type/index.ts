import { requestClient } from '#/api/request';

/** MES 设备类型列表 Request VO */
export interface MesDvMachineryTypeListReqVO {
  name?: string; // 类型名称
  status?: number; // 状态
}

/** MES 设备类型新增/修改 Request VO */
export interface MesDvMachineryTypeSaveReqVO {
  id?: number; // 编号
  code: string; // 类型编码
  name: string; // 类型名称
  parentId: number; // 父类型编号
  status: number; // 状态
  sort: number; // 显示排序
  remark?: string; // 备注
}

/** MES 设备类型 Response VO */
export interface MesDvMachineryTypeRespVO {
  id: number; // 编号
  code: string; // 类型编码
  name: string; // 类型名称
  parentId: number; // 父类型编号
  status: number; // 状态
  sort: number; // 显示排序
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询设备类型列表 */
export function getMachineryTypeList(params?: MesDvMachineryTypeListReqVO) {
  return requestClient.get<MesDvMachineryTypeRespVO[]>(
    '/mes/dv/machinery-type/list',
    { params },
  );
}

/** 查询设备类型精简列表 */
export function getSimpleMachineryTypeList(status?: number) {
  return requestClient.get<MesDvMachineryTypeRespVO[]>(
    '/mes/dv/machinery-type/simple-list',
    { params: { status } },
  );
}

/** 查询设备类型 */
export function getMachineryType(id: number) {
  return requestClient.get<MesDvMachineryTypeRespVO>(
    `/mes/dv/machinery-type/get?id=${id}`,
  );
}

/** 新增设备类型 */
export function createMachineryType(data: MesDvMachineryTypeSaveReqVO) {
  return requestClient.post<number>('/mes/dv/machinery-type/create', data);
}

/** 更新设备类型 */
export function updateMachineryType(data: MesDvMachineryTypeSaveReqVO) {
  return requestClient.put<boolean>('/mes/dv/machinery-type/update', data);
}

/** 删除设备类型 */
export function deleteMachineryType(id: number) {
  return requestClient.delete<boolean>(
    `/mes/dv/machinery-type/delete?id=${id}`,
  );
}
