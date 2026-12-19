import { requestClient } from '#/api/request';

/** MES 生产工序内容新增/修改 Request VO */
export interface MesProProcessContentSaveReqVO {
  id?: number; // 编号
  processId: number; // 工序编号
  sort: number; // 顺序编号
  content?: string; // 步骤说明
  device?: string; // 辅助设备
  material?: string; // 辅助材料
  docUrl?: string; // 材料文档 URL
  remark?: string; // 备注
}

/** MES 生产工序内容 Response VO */
export interface MesProProcessContentRespVO {
  id: number; // 编号
  processId: number; // 工序编号
  sort?: number; // 顺序编号
  content?: string; // 步骤说明
  device?: string; // 辅助设备
  material?: string; // 辅助材料
  docUrl?: string; // 材料文档 URL
  remark?: string; // 备注
  createTime: Date; // 创建时间
}

/** 查询生产工序内容列表（按工序编号） */
export function getProcessContentListByProcessId(processId: number) {
  return requestClient.get<MesProProcessContentRespVO[]>(
    `/mes/pro/process-content/list-by-process?processId=${processId}`,
  );
}

/** 查询生产工序内容 */
export function getProcessContent(id: number) {
  return requestClient.get<MesProProcessContentRespVO>(
    `/mes/pro/process-content/get?id=${id}`,
  );
}

/** 新增生产工序内容 */
export function createProcessContent(data: MesProProcessContentSaveReqVO) {
  return requestClient.post<number>('/mes/pro/process-content/create', data);
}

/** 更新生产工序内容 */
export function updateProcessContent(data: MesProProcessContentSaveReqVO) {
  return requestClient.put<boolean>('/mes/pro/process-content/update', data);
}

/** 删除生产工序内容 */
export function deleteProcessContent(id: number) {
  return requestClient.delete<boolean>(
    `/mes/pro/process-content/delete?id=${id}`,
  );
}
