import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiSandboxApi {
  /** AI 沙箱后端参数 */
  export interface SandboxBackendConfig {
    cpus?: number; // CPU 上限，为空时默认 1
    memoryMb?: number; // 内存上限，单位：MB；为空时默认 1024
    pidsLimit?: number; // 进程数上限，为空时默认 256
    networkEnabled?: boolean; // 是否允许外网，默认禁止
  }

  /** AI 沙箱配置信息 */
  export interface SandboxConfig {
    id?: number; // 编号
    name: string; // 配置名称
    backendType: number; // 执行后端，参见 AiSandboxBackendTypeEnum
    image?: string; // 容器镜像
    backendConfig?: SandboxBackendConfig; // 后端参数
    workspaceRoot?: string; // 工作目录根
    idleTimeoutSeconds?: number; // 闲置回收时间，单位：秒
    reuseEnabled?: boolean; // 是否复用容器：同一用户、同一 Agent 的会话共用实例，各用会话子目录
    userIds?: number[]; // 允许使用的用户编号；为空表示不授权任何用户
    status: number; // 状态
    agentNames?: string[]; // 绑定的 Agent 名称
    activeInstanceCount?: number; // 未回收的容器数量
    createTime?: Date; // 创建时间
  }

  /** AI 沙箱配置测试结果 */
  export interface SandboxConfigTest {
    success: boolean; // 是否通过
    message: string; // 测试过程描述
    dockerVersion?: string; // Docker 版本
    elapsedMs: number; // 测试耗时，单位：毫秒
  }
}

/** 查询沙箱配置分页（控制台） */
export function getSandboxConfigPage(params: PageParam) {
  return requestClient.get<PageResult<AiSandboxApi.SandboxConfig>>(
    '/ai1/sandbox/page',
    { params },
  );
}

/** 查询沙箱配置详情（控制台） */
export function getSandboxConfig(id: number) {
  return requestClient.get<AiSandboxApi.SandboxConfig>(
    `/ai1/sandbox/get?id=${id}`,
  );
}

/** 查询沙箱配置精简列表（控制台筛选使用，含已停用） */
export function getSandboxConfigSimpleList() {
  return requestClient.get<AiSandboxApi.SandboxConfig[]>(
    '/ai1/sandbox/simple-list',
  );
}

/** 查询当前用户可用的沙箱配置精简列表（Agent 表单使用） */
export function getUsableSandboxConfigSimpleList() {
  return requestClient.get<AiSandboxApi.SandboxConfig[]>(
    '/ai1/sandbox/usable-simple-list',
  );
}

/** 新增沙箱配置 */
export function createSandboxConfig(data: AiSandboxApi.SandboxConfig) {
  return requestClient.post('/ai1/sandbox/create', data);
}

/** 修改沙箱配置 */
export function updateSandboxConfig(data: AiSandboxApi.SandboxConfig) {
  return requestClient.put('/ai1/sandbox/update', data);
}

/** 开启、停用沙箱配置 */
export function updateSandboxConfigStatus(id: number, status: number) {
  return requestClient.put('/ai1/sandbox/update-status', null, {
    params: { id, status },
  });
}

/** 删除沙箱配置 */
export function deleteSandboxConfig(id: number) {
  return requestClient.delete(`/ai1/sandbox/delete?id=${id}`);
}

/** 按表单测试沙箱配置：不保存配置 */
export function testSandboxConfig(data: AiSandboxApi.SandboxConfig) {
  return requestClient.post<AiSandboxApi.SandboxConfigTest>(
    '/ai1/sandbox/test',
    data,
  );
}
