import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** IoT OTA 固件分页 Request VO */
export interface IotOtaFirmwarePageReqVO extends PageParam {
  name?: string; // 固件名称
  productId?: number; // 产品编号
  createTime?: string[]; // 创建时间
}

/** IoT OTA 固件创建 Request VO */
export interface IotOtaFirmwareCreateReqVO {
  name: string; // 固件名称
  description?: string; // 固件描述
  version: string; // 版本号
  productId: number; // 产品编号
  fileUrl: string; // 固件文件 URL
}

/** IoT OTA 固件更新 Request VO */
export interface IotOtaFirmwareUpdateReqVO {
  id: number; // 固件编号
  name?: string; // 固件名称
  description?: string; // 固件描述
}

/** IoT OTA 固件 Response VO */
export interface IotOtaFirmwareRespVO {
  id: number; // 固件编号
  name: string; // 固件名称
  description?: string; // 固件描述
  version: string; // 版本号
  productId: number; // 产品编号
  productName: string; // 产品名称
  fileUrl: string; // 固件文件 URL
  fileSize: number; // 固件文件大小
  fileDigestAlgorithm?: string; // 固件文件签名算法
  fileDigestValue?: string; // 固件文件签名结果
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
}

/** 查询 OTA 固件分页 */
export function getOtaFirmwarePage(params: IotOtaFirmwarePageReqVO) {
  return requestClient.get<PageResult<IotOtaFirmwareRespVO>>(
    '/iot/ota/firmware/page',
    { params },
  );
}

/** 查询 OTA 固件 */
export function getOtaFirmware(id: number) {
  return requestClient.get<IotOtaFirmwareRespVO | null>(
    `/iot/ota/firmware/get?id=${id}`,
  );
}

/** 新增 OTA 固件 */
export function createOtaFirmware(data: IotOtaFirmwareCreateReqVO) {
  return requestClient.post<number>('/iot/ota/firmware/create', data);
}

/** 更新 OTA 固件 */
export function updateOtaFirmware(data: IotOtaFirmwareUpdateReqVO) {
  return requestClient.put<boolean>('/iot/ota/firmware/update', data);
}

/** 删除 OTA 固件 */
export function deleteOtaFirmware(id: number) {
  return requestClient.delete<boolean>(`/iot/ota/firmware/delete?id=${id}`);
}
