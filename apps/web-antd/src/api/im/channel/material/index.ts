import { requestClient } from '#/api/request';

/** IM 频道素材 Response VO */
export interface ImChannelMaterialRespVO {
  id: number; // 编号
  channelId: number; // 频道编号
  type: number; // 内容类型，参见 ImChannelMaterialTypeEnum 枚举类
  title: string; // 标题
  coverUrl?: string; // 封面图
  summary?: string; // 摘要
  content?: string; // 正文；富文本 HTML
  url?: string; // 跳转链接
}

/** 获取频道素材详情；用于客户端点击图文卡片渲染详情页 */
export function getChannelMaterial(id: number) {
  return requestClient.get<ImChannelMaterialRespVO>(
    '/im/channel/material/get',
    { params: { id } },
  );
}
