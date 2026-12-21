import { requestClient } from '#/api/request';

/** OA 邮箱文件夹 */
export interface OaMailFolderRespVO {
  key: string; // 目录查询标识（标准目录、UNREAD 或自定义目录 ID）
  name: string; // 显示名称
  unreadCount: number; // 未读数量
}

/** 查询文件夹列表 */
export function getMailFolderList(accountId: number) {
  return requestClient.get<OaMailFolderRespVO[]>('/oa/mail-folder/list', {
    params: { accountId },
  });
}
