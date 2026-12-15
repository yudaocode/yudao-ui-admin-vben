import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** AI 沙箱后端参数 */
export interface AiSandboxConfigBackendConfig {
  cpus?: number; // CPU 上限，为空时默认 1
  memoryMb?: number; // 内存上限，单位：MB；为空时默认 1024
  pidsLimit?: number; // 进程数上限，为空时默认 256
  networkEnabled?: boolean; // 是否允许外网，默认禁止
}

/** AI 沙箱配置信息 */
export interface AiSandboxConfigRespVO {
  id?: number; // 编号
  name: string; // 配置名称
  backendType: number; // 执行后端，参见 AiSandboxBackendTypeEnum
  image?: string; // 容器镜像
  backendConfig?: AiSandboxConfigBackendConfig; // 后端参数
  workspaceRoot?: string; // 工作目录根
  idleTimeoutSeconds?: number; // 闲置回收时间，单位：秒
  reuseEnabled?: boolean; // 是否复用容器：同一用户、同一 Agent 的会话共用实例，各用会话子目录
  userIds?: number[]; // 允许使用的用户编号；为空表示不授权任何用户
  status: number; // 状态
  agentNames?: string[]; // 绑定的 Agent 名称
  activeInstanceCount?: number; // 未回收的容器数量
  createTime?: Date; // 创建时间
}

/** AI 沙箱配置新增/修改 Request VO */
export interface AiSandboxConfigSaveReqVO {
  id?: number; // 编号
  name: string; // 配置名称
  backendType: number; // 执行后端，参见 AiSandboxBackendTypeEnum
  image?: string; // 容器镜像
  backendConfig?: AiSandboxConfigBackendConfig; // 后端参数
  workspaceRoot?: string; // 工作目录根
  idleTimeoutSeconds?: number; // 闲置回收时间，单位：秒
  reuseEnabled?: boolean; // 是否复用容器：同一用户、同一 Agent 的会话共用实例，各用会话子目录
  userIds?: number[]; // 允许使用的用户编号；为空表示不授权任何用户
  status: number; // 状态
}

/** AI 沙箱配置测试结果 */
export interface AiSandboxConfigTestRespVO {
  success: boolean; // 是否通过
  message: string; // 测试过程描述
  dockerVersion?: string; // Docker 版本
  elapsedMs: number; // 测试耗时，单位：毫秒
}

/** AI 沙箱配置分页 Request VO */
export interface AiSandboxConfigPageReqVO extends PageParam {
  name?: string; // 配置名称，模糊匹配
  backendType?: number; // 执行后端，参见 AiSandboxBackendTypeEnum 枚举
  status?: number; // 状态，参见 CommonStatusEnum 枚举
}

/** 查询沙箱配置分页（控制台） */
export function getSandboxConfigPage(params: AiSandboxConfigPageReqVO) {
  return requestClient.get<PageResult<AiSandboxConfigRespVO>>(
    '/ai1/sandbox/page',
    { params },
  );
}

/** 查询沙箱配置详情（控制台） */
export function getSandboxConfig(id: number) {
  return requestClient.get<AiSandboxConfigRespVO>(`/ai1/sandbox/get?id=${id}`);
}

/** 查询沙箱配置精简列表（控制台筛选使用，含已停用） */
export function getSandboxConfigSimpleList() {
  return requestClient.get<AiSandboxConfigRespVO[]>('/ai1/sandbox/simple-list');
}

/** 查询当前用户可用的沙箱配置精简列表（Agent 表单使用） */
export function getUsableSandboxConfigSimpleList() {
  return requestClient.get<AiSandboxConfigRespVO[]>(
    '/ai1/sandbox/usable-simple-list',
  );
}

/** 新增沙箱配置 */
export function createSandboxConfig(data: AiSandboxConfigSaveReqVO) {
  return requestClient.post<number>('/ai1/sandbox/create', data);
}

/** 修改沙箱配置 */
export function updateSandboxConfig(data: AiSandboxConfigSaveReqVO) {
  return requestClient.put<boolean>('/ai1/sandbox/update', data);
}

/** 开启、停用沙箱配置 */
export function updateSandboxConfigStatus(id: number, status: number) {
  return requestClient.put<boolean>('/ai1/sandbox/update-status', null, {
    params: { id, status },
  });
}

/** 删除沙箱配置 */
export function deleteSandboxConfig(id: number) {
  return requestClient.delete<boolean>(`/ai1/sandbox/delete?id=${id}`);
}

/** 按表单测试沙箱配置：不保存配置 */
export function testSandboxConfig(data: AiSandboxConfigSaveReqVO) {
  return requestClient.post<AiSandboxConfigTestRespVO>(
    '/ai1/sandbox/test',
    data,
  );
}
