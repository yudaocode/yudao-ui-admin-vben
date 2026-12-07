import { requestClient } from '#/api/request';

/** 部门列表 Request VO */
export interface DeptListReqVO {
  name?: string; // 部门名称，模糊匹配
  status?: number; // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 部门创建/修改 Request VO */
export interface DeptSaveReqVO {
  id?: number; // 部门编号
  name: string; // 部门名称
  parentId?: number; // 父部门 ID
  sort: number; // 显示顺序
  leaderUserId?: number; // 负责人的用户编号
  phone?: string; // 联系电话
  email?: string; // 邮箱
  status: number; // 状态，见 CommonStatusEnum 枚举
}

/** 部门信息 Response VO */
export interface DeptRespVO {
  id: number; // 部门编号
  name: string; // 部门名称
  parentId: number; // 父部门 ID
  sort: number; // 显示顺序
  leaderUserId?: number; // 负责人的用户编号
  phone?: string; // 联系电话
  email?: string; // 邮箱
  status: number; // 状态，见 CommonStatusEnum 枚举
  createTime: Date; // 创建时间
  children?: DeptRespVO[]; // 子部门，前端构树使用
}

/** 部门精简信息 Response VO */
export interface DeptSimpleRespVO {
  id: number; // 部门编号
  name: string; // 部门名称
  parentId: number; // 父部门 ID
}

/** 查询部门精简信息列表 */
export async function getSimpleDeptList() {
  return requestClient.get<DeptSimpleRespVO[]>('/system/dept/simple-list');
}

/** 查询部门列表 */
export async function getDeptList(params?: DeptListReqVO) {
  return requestClient.get<DeptRespVO[]>('/system/dept/list', {
    params,
  });
}

/** 查询部门详情 */
export async function getDept(id: number) {
  return requestClient.get<DeptRespVO>(`/system/dept/get?id=${id}`);
}

/** 新增部门 */
export async function createDept(data: DeptSaveReqVO) {
  return requestClient.post<number>('/system/dept/create', data);
}

/** 修改部门 */
export async function updateDept(data: DeptSaveReqVO) {
  return requestClient.put<boolean>('/system/dept/update', data);
}

/** 删除部门 */
export async function deleteDept(id: number) {
  return requestClient.delete<boolean>(`/system/dept/delete?id=${id}`);
}

/** 批量删除部门 */
export async function deleteDeptList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/system/dept/delete-list?ids=${ids.join(',')}`,
  );
}
