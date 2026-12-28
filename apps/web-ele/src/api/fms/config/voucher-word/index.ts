import { requestClient } from '#/api/request';

/** FMS 凭证字新增/修改 Request VO */
export interface FmsVoucherWordSaveReqVO {
  id?: number; // 凭证字编号
  accountSetId: number; // 账套编号
  name: string; // 凭证字
  printTitle?: string; // 打印标题
  defaultStatus: boolean; // 是否默认凭证字
}

/** FMS 凭证字 Response VO */
export interface FmsVoucherWordRespVO {
  id: number; // 凭证字编号
  name: string; // 凭证字
  printTitle?: string; // 打印标题
  defaultStatus: boolean; // 是否默认凭证字
  sort: number; // 显示顺序
  accountSetId: number; // 账套编号
  createTime: Date; // 创建时间
}

/** 查询凭证字列表 */
export function getVoucherWordList(accountSetId: number) {
  return requestClient.get<FmsVoucherWordRespVO[]>(
    '/fms/config/voucher-word/list',
    { params: { accountSetId } },
  );
}

/** 查询凭证字精简列表 */
export function getSimpleVoucherWordList(accountSetId: number) {
  return requestClient.get<FmsVoucherWordRespVO[]>(
    '/fms/config/voucher-word/simple-list',
    { params: { accountSetId } },
  );
}

/** 新增凭证字 */
export function createVoucherWord(data: FmsVoucherWordSaveReqVO) {
  return requestClient.post<number>('/fms/config/voucher-word/create', data);
}

/** 更新凭证字 */
export function updateVoucherWord(data: FmsVoucherWordSaveReqVO) {
  return requestClient.put<boolean>('/fms/config/voucher-word/update', data);
}

/** 删除凭证字 */
export function deleteVoucherWord(accountSetId: number, id: number) {
  return requestClient.delete<boolean>('/fms/config/voucher-word/delete', {
    params: { accountSetId, id },
  });
}
