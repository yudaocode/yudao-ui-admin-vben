import { requestClient } from '#/api/request';

/** 会员等级列表筛选 Request VO */
export interface MemberLevelListReqVO {
  name?: string; // 等级名称
  status?: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 会员等级创建 Request VO */
export interface MemberLevelCreateReqVO {
  name: string; // 等级名称
  experience: number; // 升级经验
  level: number; // 等级
  discountPercent: number; // 享受折扣
  icon?: string; // 等级图标
  backgroundUrl?: string; // 等级背景图
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 会员等级更新 Request VO */
export interface MemberLevelUpdateReqVO {
  id: number; // 编号
  name: string; // 等级名称
  experience: number; // 升级经验
  level: number; // 等级
  discountPercent: number; // 享受折扣
  icon?: string; // 等级图标
  backgroundUrl?: string; // 等级背景图
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 会员等级 Response VO */
export interface MemberLevelRespVO {
  id: number; // 编号
  name: string; // 等级名称
  experience: number; // 升级经验
  level: number; // 等级
  discountPercent: number; // 享受折扣
  icon?: string; // 等级图标
  backgroundUrl?: string; // 等级背景图
  status: number; // 状态，参见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
}

/** 会员等级精简 Response VO */
export interface MemberLevelSimpleRespVO {
  id: number; // 编号
  name: string; // 等级名称
  icon?: string; // 等级图标
}

/** 新增会员等级 */
export function createLevel(data: MemberLevelCreateReqVO) {
  return requestClient.post<number>('/member/level/create', data);
}

/** 更新会员等级 */
export function updateLevel(data: MemberLevelUpdateReqVO) {
  return requestClient.put<boolean>('/member/level/update', data);
}

/** 删除会员等级 */
export function deleteLevel(id: number) {
  return requestClient.delete<boolean>(`/member/level/delete?id=${id}`);
}

/** 查询会员等级 */
export function getLevel(id: number) {
  return requestClient.get<MemberLevelRespVO>(`/member/level/get?id=${id}`);
}

/** 查询会员等级精简列表，只包含被开启的会员等级 */
export function getSimpleLevelList() {
  return requestClient.get<MemberLevelSimpleRespVO[]>(
    '/member/level/list-all-simple',
  );
}

/** 查询会员等级列表 */
export function getLevelList(params?: MemberLevelListReqVO) {
  return requestClient.get<MemberLevelRespVO[]>('/member/level/list', {
    params,
  });
}
