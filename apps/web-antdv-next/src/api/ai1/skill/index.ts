import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** AI 技能分页 Request VO */
export interface AiSkillPageReqVO extends PageParam {
  name?: string; // 名称，模糊匹配
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  publicStatus?: boolean; // 是否公开
  userId?: number; // 所有者编号；【我的】接口由后端填充，不传
}

/** AI 技能新增/修改 Request VO */
export interface AiSkillSaveReqVO {
  id?: number; // 编号
  name: string; // 名称：英文字母、数字、中划线，最多 100 字符，创建后不可修改
  description: string; // 简介：给人阅读，与 SKILL.md 头信息的 description 互不联动
  version: string; // 版本
  status: number; // 状态，参见 CommonStatusEnum 枚举
}

/** AI 技能 Response VO */
export interface AiSkillRespVO {
  id: number; // 编号
  name: string; // 名称
  description: string; // 简介
  version: string; // 版本
  status: number; // 状态，参见 CommonStatusEnum 枚举
  userId?: number; // 所有者编号
  publicStatus?: boolean; // 是否公开到市场（仅控制台使用，用户侧页面不展示）
  fileCount?: number; // 文件数量
  agentNames?: string[]; // 引用的 Agent 名称
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
}

/** AI 技能 SKILL.md 草稿生成 Request VO */
export interface AiSkillDraftReqVO {
  skillId: number; // 技能编号
  requirement?: string; // 需求说明
}

/** AI 技能 SKILL.md 草稿优化 Request VO */
export interface AiSkillDraftOptimizeReqVO {
  skillId: number; // 技能编号
  requirement?: string; // 优化要求
  content: string; // 当前 SKILL.md 内容
}

/** AI 技能文件 Response VO */
export interface AiSkillFileRespVO {
  id: number; // 编号
  skillId: number; // 技能编号
  parentId: number; // 父目录编号
  name: string; // 名称
  type: number; // 类型，参见 AiSkillFileTypeEnum 枚举
  fileType?: string; // 文件扩展名
  content?: string; // 文件内容
  fileSize: number; // 内容字节数
  locked: boolean; // 是否固定
  sort: number; // 排序
  createTime: Date; // 创建时间
  updateTime: Date; // 更新时间
  children?: AiSkillFileRespVO[]; // 子节点，前端构建树时使用
}

/** AI 技能文件新增 Request VO */
export interface AiSkillFileCreateReqVO {
  skillId: number; // 技能编号
  parentId: number; // 父目录编号
  name: string; // 名称
  type: number; // 类型，参见 AiSkillFileTypeEnum 枚举
}

/** AI 技能文件重命名 Request VO */
export interface AiSkillFileRenameReqVO {
  id: number; // 编号
  name: string; // 新名称
}

/** AI 技能文件移动 Request VO */
export interface AiSkillFileMoveReqVO {
  id: number; // 编号
  parentId: number; // 目标父目录编号
}

/** AI 技能文件保存内容 Request VO */
export interface AiSkillFileContentReqVO {
  id: number; // 编号
  content: string; // 文件内容
}

/** 查询技能分页（控制台） */
export function getSkillPage(params: AiSkillPageReqVO) {
  return requestClient.get<PageResult<AiSkillRespVO>>('/ai1/skill/page', {
    params,
  });
}

/** 查询【我的】技能分页 */
export function getSkillMyPage(params: AiSkillPageReqVO) {
  return requestClient.get<PageResult<AiSkillRespVO>>('/ai1/skill/my-page', {
    params,
  });
}

/** 查询技能市场分页 */
export function getSkillMarketPage(params: AiSkillPageReqVO) {
  return requestClient.get<PageResult<AiSkillRespVO>>(
    '/ai1/skill/market-page',
    { params },
  );
}

/** 查询技能：本人的、公开的，或拥有发布权限的管理员可看 */
export function getSkill(id: number) {
  return requestClient.get<AiSkillRespVO>(`/ai1/skill/get?id=${id}`);
}

/** 查询可用技能精简列表：只有编号、名称、描述 */
export function getSimpleSkillList() {
  return requestClient.get<AiSkillRespVO[]>('/ai1/skill/simple-list');
}

/** 新增【我的】技能 */
export function createSkillMy(data: AiSkillSaveReqVO) {
  return requestClient.post<number>('/ai1/skill/create-my', data);
}

/** ZIP 导入【我的】技能：单个 ZIP 对应一个技能，根级必须有 SKILL.md */
export function importSkillMy(file: File) {
  return requestClient.upload<number>('/ai1/skill/import-my', { file });
}

/** AI 生成 SKILL.md 草稿：按需求说明生成整篇，不带当前内容；只返回文本，不落库 */
export function generateSkillDraft(data: AiSkillDraftReqVO) {
  return requestClient.post<string>('/ai1/skill/generate-draft', data, {
    timeout: 120_000,
  });
}

/** AI 优化 / 改写 SKILL.md 草稿：基于非空的当前内容；只返回文本，不落库 */
export function optimizeSkillDraft(data: AiSkillDraftOptimizeReqVO) {
  return requestClient.post<string>('/ai1/skill/optimize-draft', data, {
    timeout: 120_000,
  });
}

/** 更新【我的】技能 */
export function updateSkillMy(data: AiSkillSaveReqVO) {
  return requestClient.put<boolean>('/ai1/skill/update-my', data);
}

/** 上架、下架技能市场 */
export function updateSkillPublicStatus(id: number, publicStatus: boolean) {
  return requestClient.put<boolean>('/ai1/skill/update-public-status', null, {
    params: { id, publicStatus },
  });
}

/** 删除【我的】技能 */
export function deleteSkillMy(id: number) {
  return requestClient.delete<boolean>(`/ai1/skill/delete-my?id=${id}`);
}

/** 查询技能文件列表 */
export function getSkillFileList(skillId: number) {
  return requestClient.get<AiSkillFileRespVO[]>(
    `/ai1/skill/file/list?skillId=${skillId}`,
  );
}

/** 查询技能文件 */
export function getSkillFile(id: number) {
  return requestClient.get<AiSkillFileRespVO>(`/ai1/skill/file/get?id=${id}`);
}

/** 新增技能目录或文件 */
export function createSkillFile(data: AiSkillFileCreateReqVO) {
  return requestClient.post<number>('/ai1/skill/file/create', data);
}

/** 重命名技能目录或文件 */
export function renameSkillFile(data: AiSkillFileRenameReqVO) {
  return requestClient.put<boolean>('/ai1/skill/file/rename', data);
}

/** 移动技能目录或文件 */
export function moveSkillFile(data: AiSkillFileMoveReqVO) {
  return requestClient.put<boolean>('/ai1/skill/file/move', data);
}

/** 更新技能文件内容 */
export function updateSkillFileContent(data: AiSkillFileContentReqVO) {
  return requestClient.put<boolean>('/ai1/skill/file/update-content', data);
}

/** 删除技能目录或文件 */
export function deleteSkillFile(id: number) {
  return requestClient.delete<boolean>(`/ai1/skill/file/delete?id=${id}`);
}
