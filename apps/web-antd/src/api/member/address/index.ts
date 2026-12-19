import { requestClient } from '#/api/request';

/** 用户收件地址 Response VO */
export interface AddressRespVO {
  id: number; // 收件地址编号
  name: string; // 收件人名称
  mobile: string; // 手机号
  areaId: number; // 地区编码
  areaName?: string; // 地区名称
  detailAddress: string; // 收件详细地址
  defaultStatus: boolean; // 是否默认
  createTime: Date; // 创建时间
}

/** 查询用户收件地址列表 */
export function getAddressList(params: { userId: number }) {
  return requestClient.get<AddressRespVO[]>('/member/address/list', { params });
}
