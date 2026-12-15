import { requestClient } from '#/api/request';

/** OA 笔记目录 */
export interface OaNoteCategoryRespVO {
  id?: number; // 目录编号
  name: string; // 目录名称
  sort: number; // 显示排序
  createTime?: Date; // 创建时间
}

/** OA 笔记目录新增/修改 Request VO */
export interface OaNoteCategorySaveReqVO {
  id?: number; // 目录编号
  name: string; // 目录名称
  sort: number; // 显示排序
}

/** 查询笔记目录列表 */
export function getNoteCategoryList() {
  return requestClient.get<OaNoteCategoryRespVO[]>('/oa/note-category/list');
}

/** 查询笔记目录详情 */
export function getNoteCategory(id: number) {
  return requestClient.get<OaNoteCategoryRespVO>('/oa/note-category/get', {
    params: { id },
  });
}

/** 查询笔记目录精简列表 */
export function getSimpleNoteCategoryList() {
  return requestClient.get<OaNoteCategoryRespVO[]>(
    '/oa/note-category/simple-list',
  );
}

/** 新增笔记目录 */
export function createNoteCategory(data: Partial<OaNoteCategorySaveReqVO>) {
  return requestClient.post<number>('/oa/note-category/create', data);
}

/** 修改笔记目录 */
export function updateNoteCategory(data: Partial<OaNoteCategorySaveReqVO>) {
  return requestClient.put<boolean>('/oa/note-category/update', data);
}

/** 删除笔记目录 */
export function deleteNoteCategory(id: number) {
  return requestClient.delete<boolean>('/oa/note-category/delete', {
    params: { id },
  });
}
