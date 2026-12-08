import { requestClient } from '#/api/request';

/** MES 人力资源新增/修改 Request VO */
export interface MesMdWorkstationWorkerSaveReqVO {
  id?: number; // 编号
  workstationId: number; // 工作站编号
  postId: number; // 岗位编号
  quantity: number; // 数量
  remark?: string; // 备注
}

/** MES 人力资源 Response VO */
export interface MesMdWorkstationWorkerRespVO {
  id: number; // 编号
  workstationId: number; // 工作站编号
  postId: number; // 岗位编号
  postName?: string; // 岗位名称
  quantity?: number; // 数量
  remark?: string; // 备注
  createTime?: Date; // 创建时间
}

/** 查询工作站人力资源列表 */
export function getWorkstationWorkerList(workstationId: number) {
  return requestClient.get<MesMdWorkstationWorkerRespVO[]>(
    '/mes/md-workstation-worker/list-by-workstation',
    { params: { workstationId } },
  );
}

/** 新增工作站人力资源 */
export function createWorkstationWorker(data: MesMdWorkstationWorkerSaveReqVO) {
  return requestClient.post<number>('/mes/md-workstation-worker/create', data);
}

/** 修改工作站人力资源 */
export function updateWorkstationWorker(data: MesMdWorkstationWorkerSaveReqVO) {
  return requestClient.put<boolean>('/mes/md-workstation-worker/update', data);
}

/** 删除工作站人力资源 */
export function deleteWorkstationWorker(id: number) {
  return requestClient.delete<boolean>(
    `/mes/md-workstation-worker/delete?id=${id}`,
  );
}
