import { requestClient } from '#/api/request';

/** 地区节点 Response VO */
export interface AreaNodeRespVO {
  id: number; // 编号
  name: string; // 名字
  children?: AreaNodeRespVO[]; // 子节点
}

/** 查询地区树 */
export function getAreaTree() {
  return requestClient.get<AreaNodeRespVO[]>('/system/area/tree');
}

/** 查询 IP 对应的地区名 */
export function getAreaByIp(ip: string) {
  return requestClient.get<string>(`/system/area/get-by-ip?ip=${ip}`);
}
