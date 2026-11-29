import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

export namespace AiMcpApi {
  /** AI MCP 工具信息 */
  export interface McpTool {
    name: string; // 工具名称
    title?: string; // 工具标题
    description?: string; // 工具描述
  }

  /** AI MCP 信息 */
  export interface Mcp {
    id?: number; // 编号
    name: string; // 名称
    transport: string; // 传输方式，参见 AiMcpTransportEnum
    url?: string; // 服务地址
    headers?: Record<string, string>; // 请求头
    config?: string; // MCP 配置
    status: number; // 状态
    description?: string; // 描述
    requestTimeoutMs?: number; // 请求超时时间，单位：毫秒
    allowedTools?: string[]; // 允许使用的工具，为空表示没有勾选任何工具
    snapshotTools?: McpTool[]; // 工具快照：最近一次测试连接发现的工具
    userId?: number; // 所有者编号
    publicStatus?: boolean; // 是否公开到市场（仅控制台使用，用户侧不展示）
    agentNames?: string[]; // 引用的 Agent 名称
    createTime?: Date; // 创建时间
    updateTime?: Date; // 更新时间
  }

  /** AI MCP 测试连接请求：只含连接字段 */
  export interface McpTestReq {
    transport: string; // 传输方式，参见 AiMcpTransportEnum
    url?: string; // 服务地址
    headers?: Record<string, string>; // 请求头
    config?: string; // MCP 配置
    requestTimeoutMs?: number; // 请求超时时间，单位：毫秒
  }

  /** AI MCP 连通测试结果 */
  export interface McpConnect {
    connectable: boolean; // 是否连通
    serverName?: string; // 服务名称
    serverVersion?: string; // 服务版本
    instructions?: string; // 服务说明
    toolCount: number; // 可用工具数量
    elapsedMs: number; // 测试耗时，单位：毫秒
    message: string; // 测试过程描述
    tools?: McpTool[]; // 可用工具明细
  }
}

/** 查询 MCP 分页（控制台）：不含请求头、环境变量 */
export function getMcpPage(params: PageParam) {
  return requestClient.get<PageResult<AiMcpApi.Mcp>>('/ai1/mcp/page', {
    params,
  });
}

/** 查询我的 MCP 分页 */
export function getMcpMyPage(params: PageParam) {
  return requestClient.get<PageResult<AiMcpApi.Mcp>>('/ai1/mcp/my-page', {
    params,
  });
}

/** 查询 MCP 市场分页：不含连接配置 */
export function getMcpMarketPage(params: PageParam) {
  return requestClient.get<PageResult<AiMcpApi.Mcp>>('/ai1/mcp/market-page', {
    params,
  });
}

/** 查询 MCP 详情（控制台）：不含请求头、环境变量 */
export function getMcp(id: number) {
  return requestClient.get<AiMcpApi.Mcp>(`/ai1/mcp/get?id=${id}`);
}

/** 查询我的 MCP 详情 */
export function getMcpMy(id: number) {
  return requestClient.get<AiMcpApi.Mcp>(`/ai1/mcp/get-my?id=${id}`);
}

/** 查询当前用户可用的 MCP 精简列表 */
export function getMcpSimpleList() {
  return requestClient.get<AiMcpApi.Mcp[]>('/ai1/mcp/simple-list');
}

/** 新增我的 MCP */
export function createMcpMy(data: AiMcpApi.Mcp) {
  return requestClient.post<number>('/ai1/mcp/create-my', data);
}

/** 修改我的 MCP：完整表单，或仅传 { id, allowedTools } 只更新允许的工具 */
export function updateMcpMy(data: Partial<AiMcpApi.Mcp>) {
  return requestClient.put('/ai1/mcp/update-my', data);
}

/** 上架/下架 MCP 到市场（控制台） */
export function updateMcpPublicStatus(id: number, publicStatus: boolean) {
  return requestClient.put('/ai1/mcp/update-public-status', null, {
    params: { id, publicStatus },
  });
}

/** 删除我的 MCP */
export function deleteMcpMy(id: number) {
  return requestClient.delete(`/ai1/mcp/delete-my?id=${id}`);
}

/** 按表单连接配置测试我的 MCP 连通：不保存配置、不刷新工具快照（新增、编辑弹窗使用） */
export function testMcp(data: AiMcpApi.McpTestReq) {
  return requestClient.post<AiMcpApi.McpConnect>('/ai1/mcp/test-connect', data);
}
