import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** IoT 设备分组分页 Request VO */
export interface IotDeviceGroupPageReqVO extends PageParam {
  name?: string; // 分组名字
  createTime?: string[]; // 创建时间
}

/** IoT 设备分组新增/修改 Request VO */
export interface IotDeviceGroupSaveReqVO {
  id?: number; // 分组 ID
  name: string; // 分组名字
  status?: number; // 分组状态，参见 CommonStatusEnum 枚举
  description?: string; // 分组描述
}

/** IoT 设备分组 Response VO */
export interface IotDeviceGroupRespVO {
  id: number; // 分组 ID
  name: string; // 分组名字
  status?: number; // 分组状态，参见 CommonStatusEnum 枚举
  description?: string; // 分组描述
  createTime?: Date; // 创建时间
  deviceCount?: number; // 设备数量
}

/** 查询设备分组分页 */
export function getDeviceGroupPage(params: IotDeviceGroupPageReqVO) {
  return requestClient.get<PageResult<IotDeviceGroupRespVO>>(
    '/iot/device-group/page',
    { params },
  );
}

/** 查询设备分组 */
export function getDeviceGroup(id: number) {
  return requestClient.get<IotDeviceGroupRespVO>(
    `/iot/device-group/get?id=${id}`,
  );
}

/** 新增设备分组 */
export function createDeviceGroup(data: IotDeviceGroupSaveReqVO) {
  return requestClient.post<number>('/iot/device-group/create', data);
}

/** 更新设备分组 */
export function updateDeviceGroup(data: IotDeviceGroupSaveReqVO) {
  return requestClient.put<boolean>('/iot/device-group/update', data);
}

/** 删除设备分组 */
export function deleteDeviceGroup(id: number) {
  return requestClient.delete<boolean>(`/iot/device-group/delete?id=${id}`);
}

/** 查询设备分组精简列表 */
export function getSimpleDeviceGroupList(status?: number) {
  return requestClient.get<IotDeviceGroupRespVO[]>(
    '/iot/device-group/simple-list',
    { params: { status } },
  );
}
