import { requestClient } from '#/api/request';

/** OA 云盘共享权限 */
export interface OaFilePermissionRespVO {
  id?: number; // 编号
  nodeId: number; // 文件节点
  subjectType: number; // 主体类型
  subjectId?: number; // 主体编号
  level: number; // 权限级别
  inherit: boolean; // 是否继承
  expireTime?: Date; // 到期时间
}

/** 云盘共享权限 Request VO */
export interface OaFilePermissionSaveReqVO {
  nodeId: number; // 节点编号
  subjectType: number; // 共享主体，参见 OaFileSubjectTypeEnum 枚举
  subjectId?: number; // 主体编号
  level: number; // 权限级别
  inherit: boolean; // 是否继承
  expireTime?: Date; // 到期时间
}

/** 查询文件共享权限列表 */
export function getFilePermissionList(nodeId: number) {
  return requestClient.get<OaFilePermissionRespVO[]>(
    '/oa/file-permission/list',
    { params: { nodeId } },
  );
}

/** 保存共享权限 */
export function saveFilePermission(data: OaFilePermissionSaveReqVO) {
  return requestClient.post<number>('/oa/file-permission/save', data);
}

/** 取消共享权限 */
export function deleteFilePermission(id: number) {
  return requestClient.delete<boolean>('/oa/file-permission/delete', {
    params: { id },
  });
}
