import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** IoT 设备 OPC UA 点位配置分页 Request VO */
export interface IotDeviceOpcUaPointPageReqVO extends PageParam {
  deviceId?: number; // 设备编号
  nodeId?: string; // NodeId（模糊匹配）
  collectMode?: number; // 采集方式，参见 IotOpcUaCollectModeEnum 枚举
  status?: number; // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 设备 OPC UA 点位配置新增/修改 Request VO */
export interface IotDeviceOpcUaPointSaveReqVO {
  id?: number; // 主键
  deviceId: number; // 设备编号
  thingModelId: number; // 物模型属性编号
  nodeId: string; // NodeId
  collectMode: number; // 采集方式，参见 IotOpcUaCollectModeEnum 枚举
  collectInterval: number; // 采集间隔（毫秒）
  writable?: boolean; // 是否可写（默认 false；物模型属性需要为读写）
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** IoT 设备 OPC UA 点位配置 Response VO */
export interface IotDeviceOpcUaPointRespVO {
  id: number; // 主键
  deviceId: number; // 设备编号
  thingModelId: number; // 物模型属性编号
  identifier?: string; // 属性标识符（关联物模型；物模型失效时为空）
  name?: string; // 属性名称（关联物模型；物模型失效时为空）
  thingModelValid: boolean; // 物模型属性是否有效（已删除或不再是属性时为 false）
  nodeId: string; // NodeId
  collectMode: number; // 采集方式，参见 IotOpcUaCollectModeEnum 枚举
  collectInterval: number; // 采集间隔（毫秒）
  writable: boolean; // 是否可写
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** 查询设备 OPC UA 点位配置分页 */
export function getDeviceOpcUaPointPage(params: IotDeviceOpcUaPointPageReqVO) {
  return requestClient.get<PageResult<IotDeviceOpcUaPointRespVO>>(
    '/iot/device-opc-ua-point/page',
    { params },
  );
}

/** 查询设备 OPC UA 点位配置 */
export function getDeviceOpcUaPoint(id: number) {
  return requestClient.get<IotDeviceOpcUaPointRespVO | null>(
    `/iot/device-opc-ua-point/get?id=${id}`,
  );
}

/** 新增设备 OPC UA 点位配置 */
export function createDeviceOpcUaPoint(data: IotDeviceOpcUaPointSaveReqVO) {
  return requestClient.post<number>('/iot/device-opc-ua-point/create', data);
}

/** 更新设备 OPC UA 点位配置 */
export function updateDeviceOpcUaPoint(data: IotDeviceOpcUaPointSaveReqVO) {
  return requestClient.put<boolean>('/iot/device-opc-ua-point/update', data);
}

/** 删除设备 OPC UA 点位配置 */
export function deleteDeviceOpcUaPoint(id: number) {
  return requestClient.delete<boolean>(
    `/iot/device-opc-ua-point/delete?id=${id}`,
  );
}
