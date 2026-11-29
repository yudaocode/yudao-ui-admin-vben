import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiSkillApi {
  /** AI 技能信息 */
  export interface Skill {
    id?: number; // 编号
    name: string; // 名称：英文字母、数字、中划线，最多 100 字符，创建后不可修改
    description?: string; // 简介：给人阅读，与 SKILL.md 头信息的 description 互不联动
    version: string; // 版本
    status: number; // 状态
    userId?: number; // 所有者编号：新增时由服务端取登录用户
    publicStatus?: boolean; // 是否公开到市场（仅控制台使用，用户侧页面不展示）
    fileCount?: number; // 文件数量
    agentNames?: string[]; // 引用的 Agent 名称
    createTime?: Date; // 创建时间
    updateTime?: Date; // 更新时间
  }

  /** AI 技能文件信息 */
  export interface SkillFile {
    id: number; // 编号
    skillId: number; // 技能编号
    parentId: number; // 父目录编号
    name: string; // 名称
    type: number; // 类型，参见 AiSkillFileTypeEnum
    fileType?: string; // 文件扩展名
    content?: string; // 文件内容
    fileSize?: number; // 内容字节数
    locked: boolean; // 是否固定
    sort: number; // 排序
    createTime?: Date; // 创建时间
    updateTime?: Date; // 更新时间
    children?: SkillFile[]; // 子节点
  }
}

/** 查询技能分页（控制台，ai1:skill:query） */
export function getSkillPage(params: PageParam) {
  return requestClient.get<PageResult<AiSkillApi.Skill>>('/ai1/skill/page', {
    params,
  });
}

/** 查询我的技能分页 */
export function getSkillMyPage(params: PageParam) {
  return requestClient.get<PageResult<AiSkillApi.Skill>>('/ai1/skill/my-page', {
    params,
  });
}

/** 查询技能市场分页 */
export function getSkillMarketPage(params: PageParam) {
  return requestClient.get<PageResult<AiSkillApi.Skill>>(
    '/ai1/skill/market-page',
    { params },
  );
}

/** 查询技能详情：本人的、公开的，或拥有发布权限的管理员可看 */
export function getSkill(id: number) {
  return requestClient.get<AiSkillApi.Skill>(`/ai1/skill/get?id=${id}`);
}

/** 查询当前用户可用的技能精简列表：只有编号、名称、描述 */
export function getSkillSimpleList() {
  return requestClient.get<AiSkillApi.Skill[]>('/ai1/skill/simple-list');
}

/** 新增我的技能 */
export function createSkillMy(data: AiSkillApi.Skill) {
  return requestClient.post<number>('/ai1/skill/create-my', data);
}

/** ZIP 导入我的技能：单个 ZIP 对应一个技能，根级必须有 SKILL.md */
export function importSkillMy(file: File) {
  return requestClient.upload<number>('/ai1/skill/import-my', { file });
}

/** AI 生成 SKILL.md 草稿：按需求说明生成整篇，不带当前内容；只返回文本，不落库 */
export function generateSkillDraft(data: {
  requirement?: string;
  skillId: number;
}) {
  return requestClient.post<string>('/ai1/skill/generate-draft', data, {
    timeout: 120_000,
  });
}

/** AI 优化 / 改写 SKILL.md 草稿：基于非空的当前内容；只返回文本，不落库 */
export function optimizeSkillDraft(data: {
  content: string;
  requirement?: string;
  skillId: number;
}) {
  return requestClient.post<string>('/ai1/skill/optimize-draft', data, {
    timeout: 120_000,
  });
}

/** 修改我的技能 */
export function updateSkillMy(data: AiSkillApi.Skill) {
  return requestClient.put('/ai1/skill/update-my', data);
}

/** 上架/下架技能到市场（控制台，ai1:skill:publish） */
export function updateSkillPublicStatus(id: number, publicStatus: boolean) {
  return requestClient.put('/ai1/skill/update-public-status', null, {
    params: { id, publicStatus },
  });
}

/** 删除我的技能 */
export function deleteSkillMy(id: number) {
  return requestClient.delete(`/ai1/skill/delete-my?id=${id}`);
}

/** 查询技能文件列表 */
export function getSkillFileList(skillId: number) {
  return requestClient.get<AiSkillApi.SkillFile[]>(
    `/ai1/skill/file/list?skillId=${skillId}`,
  );
}

/** 查询技能文件详情 */
export function getSkillFile(id: number) {
  return requestClient.get<AiSkillApi.SkillFile>(
    `/ai1/skill/file/get?id=${id}`,
  );
}

/** 新增技能文件 */
export function createSkillFile(data: {
  name: string;
  parentId: number;
  skillId: number;
  type: number;
}) {
  return requestClient.post<number>('/ai1/skill/file/create', data);
}

/** 重命名技能文件 */
export function renameSkillFile(data: { id: number; name: string }) {
  return requestClient.put('/ai1/skill/file/rename', data);
}

/** 移动技能文件 */
export function moveSkillFile(data: { id: number; parentId: number }) {
  return requestClient.put('/ai1/skill/file/move', data);
}

/** 修改技能文件内容 */
export function updateSkillFileContent(data: { content: string; id: number }) {
  return requestClient.put('/ai1/skill/file/update-content', data);
}

/** 删除技能文件 */
export function deleteSkillFile(id: number) {
  return requestClient.delete(`/ai1/skill/file/delete?id=${id}`);
}
