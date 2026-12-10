import { requestClient } from '#/api/request';

/** 知识库回收站记录 Response VO */
export interface PmsKnowledgeRecycleRespVO {
  id: number; // 回收站记录编号
  libraryId: number; // 知识库编号
  type: number; // 对象类型，参见 PmsKnowledgeObjectTypeEnum 枚举
  entityId: number; // 对象编号
  name: string; // 对象名称
  fileSize?: number; // 文件大小，单位：字节
  deleteUserId: number; // 删除人用户编号
  deleteUserName?: string; // 删除人姓名
  deleteTime: number; // 删除时间
  parentId?: number; // 父对象编号，回收站详情中用于组装层级
  folderId?: number; // 所属文件夹编号，回收站详情中用于组装层级
}

/** 知识库回收站详情级联内容项 Response VO */
export interface PmsKnowledgeRecycleDetailItemRespVO {
  id: number; // 内容编号
  type: number; // 内容类型，参见 PmsKnowledgeObjectTypeEnum 枚举
  name: string; // 内容名称
  parentId?: number; // 父文档或父文件夹编号
  folderId?: number; // 所属文件夹编号
  deleteTime?: number; // 删除时间
}

/** 知识库回收站详情 Response VO */
export interface PmsKnowledgeRecycleDetailRespVO {
  root: PmsKnowledgeRecycleRespVO; // 根回收站记录
  children: PmsKnowledgeRecycleDetailItemRespVO[]; // 级联删除内容
}

/** 知识库回收站内容预览 Response VO */
export interface PmsKnowledgeRecyclePreviewRespVO {
  id: number; // 内容编号
  type: number; // 内容类型，参见 PmsKnowledgeDocumentTypeEnum 枚举
  name: string; // 内容名称
  content?: string; // 文档正文或文件地址
  fileType?: string; // 文件类型
  fileSize?: number; // 文件大小，单位：字节
}

/** 查询已删除知识库列表 */
export function getKnowledgeLibraryRecycleList() {
  return requestClient.get<PmsKnowledgeRecycleRespVO[]>(
    '/pms/kb/recycle/library-list',
  );
}

/** 查询知识库最近删除内容列表 */
export function getKnowledgeContentRecycleList(libraryId: number) {
  return requestClient.get<PmsKnowledgeRecycleRespVO[]>(
    '/pms/kb/recycle/content-list',
    { params: { libraryId } },
  );
}

/** 查询知识库最近删除内容详情 */
export function getKnowledgeContentRecycleDetail(id: number) {
  return requestClient.get<PmsKnowledgeRecycleDetailRespVO>(
    '/pms/kb/recycle/content-detail',
    { params: { id } },
  );
}

/** 预览知识库最近删除内容 */
export function getKnowledgeContentRecyclePreview(
  id: number,
  entityId?: number,
) {
  return requestClient.get<PmsKnowledgeRecyclePreviewRespVO>(
    '/pms/kb/recycle/content-preview',
    { params: { id, entityId } },
  );
}

/** 恢复回收站对象 */
export function restoreKnowledgeRecycle(id: number) {
  return requestClient.put<boolean>('/pms/kb/recycle/restore', null, {
    params: { id },
  });
}

/** 彻底删除回收站对象 */
export function permanentDeleteKnowledgeRecycle(id: number) {
  return requestClient.delete<boolean>('/pms/kb/recycle/permanent-delete', {
    params: { id },
  });
}
