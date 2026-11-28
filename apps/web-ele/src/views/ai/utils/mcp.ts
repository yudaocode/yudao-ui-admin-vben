import type { AiMcpApi } from '#/api/ai/mcp';

import { AiMcpTransportEnum } from '@vben/constants';

/** 获得 MCP 服务地址：本地进程没有地址（启动命令在编辑表单回显）；地址由接口去除查询参数后返回 */
export function formatMcpDisplayUrl(
  mcp: Pick<AiMcpApi.Mcp, 'transport' | 'url'>,
): string {
  return mcp.transport === AiMcpTransportEnum.STDIO
    ? '本地进程'
    : mcp.url || '-';
}
