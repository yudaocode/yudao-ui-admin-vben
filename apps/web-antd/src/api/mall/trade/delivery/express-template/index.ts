import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** 快递运费模板分页 Request VO */
export interface DeliveryExpressTemplatePageReqVO extends PageParam {
  name?: string; // 模板名称
  chargeMode?: number; // 配送计费方式，参见 DeliveryExpressChargeModeEnum 枚举
  createTime?: string[]; // 创建时间
}

/** 快递运费模板 Response VO */
export interface DeliveryExpressTemplateRespVO {
  name: string; // 模板名称
  chargeMode: number; // 配送计费方式，参见 DeliveryExpressChargeModeEnum 枚举
  sort: number; // 排序
  id: number; // 编号，自增
  createTime: Date; // 创建时间
}

/** 快递运费模板的详细 Response VO */
export interface DeliveryExpressTemplateDetailRespVO {
  name: string; // 模板名称
  chargeMode: number; // 配送计费方式，参见 DeliveryExpressChargeModeEnum 枚举
  sort: number; // 排序
  id: number; // 编号
  charges: DeliveryExpressTemplateChargeRespVO[]; // 运费模板运费设置
  frees: DeliveryExpressTemplateFreeRespVO[]; // 运费模板包邮区域
}

/** 快递运费模板运费设置 Response VO */
export interface DeliveryExpressTemplateChargeRespVO {
  id: number; // 编号
  areaIds: number[]; // 区域编号列表
  startCount: number; // 首件数量
  startPrice: number; // 起步价
  extraCount: number; // 续件数量
  extraPrice: number; // 额外价
}

/** 快递运费模板包邮设置 Response VO */
export interface DeliveryExpressTemplateFreeRespVO {
  areaIds: number[]; // 区域编号列表
  freePrice: number; // 包邮金额
  freeCount: number; // 包邮件数
}

/** 快递运费模板运费设置创建/修改 Request VO */
export interface DeliveryExpressTemplateChargeSaveReqVO {
  id?: number; // 编号
  areaIds: number[]; // 区域编号列表
  startCount: number; // 首件数量
  startPrice: number; // 起步价
  extraCount: number; // 续件数量
  extraPrice: number; // 额外价
}

/** 快递运费模板包邮设置创建/修改 Request VO */
export interface DeliveryExpressTemplateFreeSaveReqVO {
  areaIds: number[]; // 区域编号列表
  freePrice: number; // 包邮金额
  freeCount: number; // 包邮件数
}

/** 模版精简信息 Response VO */
export interface DeliveryExpressTemplateSimpleRespVO {
  id: number; // 模版编号
  name: string; // 模板名称
}

/** 快递运费模板创建/修改 Request VO */
export interface DeliveryExpressTemplateSaveReqVO {
  id?: number; // 编号
  name: string; // 模板名称
  chargeMode: number; // 配送计费方式，参见 DeliveryExpressChargeModeEnum 枚举
  sort: number; // 排序
  charges?: DeliveryExpressTemplateChargeSaveReqVO[]; // 区域运费列表
  frees?: DeliveryExpressTemplateFreeSaveReqVO[]; // 包邮区域列表
}

/** 查询快递运费模板分页 */
export function getDeliveryExpressTemplatePage(
  params: DeliveryExpressTemplatePageReqVO,
) {
  return requestClient.get<PageResult<DeliveryExpressTemplateRespVO>>(
    '/trade/delivery/express-template/page',
    { params },
  );
}

/** 查询快递运费模板 */
export function getDeliveryExpressTemplate(id: number) {
  return requestClient.get<DeliveryExpressTemplateDetailRespVO>(
    `/trade/delivery/express-template/get?id=${id}`,
  );
}

/** 查询快递运费模板精简列表 */
export function getSimpleDeliveryExpressTemplateList() {
  return requestClient.get<DeliveryExpressTemplateSimpleRespVO[]>(
    '/trade/delivery/express-template/list-all-simple',
  );
}

/** 新增快递运费模板 */
export function createDeliveryExpressTemplate(
  data: DeliveryExpressTemplateSaveReqVO,
) {
  return requestClient.post<number>(
    '/trade/delivery/express-template/create',
    data,
  );
}

/** 更新快递运费模板 */
export function updateDeliveryExpressTemplate(
  data: DeliveryExpressTemplateSaveReqVO,
) {
  return requestClient.put<boolean>(
    '/trade/delivery/express-template/update',
    data,
  );
}

/** 删除快递运费模板 */
export function deleteDeliveryExpressTemplate(id: number) {
  return requestClient.delete<boolean>(
    `/trade/delivery/express-template/delete?id=${id}`,
  );
}
