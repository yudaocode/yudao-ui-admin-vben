import { requestClient } from '#/api/request';

/** 知识库文档分享 Response VO */
export interface PmsKnowledgeDocumentShareRespVO {
  id: number; // 分享编号
  documentId: number; // 文档编号
  shareUserIds: number[]; // 内部分享成员用户编号列表
  token: string; // 外部查看令牌
  status: number; // 分享状态，参见 CommonStatusEnum 枚举
  createTime: number; // 创建时间
  closeUserId?: number; // 关闭人用户编号
  closeTime?: number; // 关闭时间
}

/** 知识库文档公开分享 Response VO */
export interface PmsKnowledgeDocumentSharePublicRespVO {
  id: number; // 文档编号
  title: string; // 文档标题
  content?: string; // 文档内容或文件地址
  previewUrl?: string; // 文件临时预览地址
  type: number; // 文档类型，参见 PmsKnowledgeDocumentTypeEnum 枚举
  fileType?: string; // 文件类型
  updateTime: number; // 更新时间
}

/** 知识库文档分享保存 Request VO */
export interface PmsKnowledgeDocumentShareSaveReqVO {
  documentId: number; // 文档编号
  shareUserIds?: number[]; // 内部分享成员用户编号列表
}

/** 知识库文档分享成员列表更新 Request VO */
export interface PmsKnowledgeDocumentShareUpdateMemberListReqVO {
  documentId: number; // 文档编号
  shareUserIds?: number[]; // 内部分享成员用户编号列表
}

/** 查询文档分享配置 */
export function getKnowledgeDocumentShare(documentId: number) {
  return requestClient.get<PmsKnowledgeDocumentShareRespVO | undefined>(
    '/pms/kb/document-share/get',
    { params: { documentId } },
  );
}

/** 开启文档分享 */
export function openKnowledgeDocumentShare(
  data: PmsKnowledgeDocumentShareSaveReqVO,
) {
  return requestClient.post<PmsKnowledgeDocumentShareRespVO>(
    '/pms/kb/document-share/open',
    data,
  );
}

/** 更新文档内部分享成员 */
export function updateKnowledgeDocumentShareMemberList(
  data: PmsKnowledgeDocumentShareUpdateMemberListReqVO,
) {
  return requestClient.put<boolean>(
    '/pms/kb/document-share/update-member-list',
    data,
  );
}

/** 关闭文档分享 */
export function closeKnowledgeDocumentShare(documentId: number) {
  return requestClient.put<boolean>('/pms/kb/document-share/close', null, {
    params: { documentId },
  });
}

/** 按分享令牌查询文档 */
export function getPublicKnowledgeDocument(token: string) {
  return requestClient.get<PmsKnowledgeDocumentSharePublicRespVO>(
    '/pms/kb/document-share/get-by-token',
    { params: { token } },
  );
}
