import type { Ref } from 'vue';

import type { ReplyType } from '@vben/constants';

import { unref } from 'vue';

/** 回复的消息内容 */
export interface Reply {
  accountId: number; // 公众号账号的编号
  articles?: any[]; // 图文列表
  content?: null | string; // 文本内容
  description?: null | string; // 描述
  hqMusicUrl?: null | string; // 高质量音乐链接
  introduction?: null | string; // 视频介绍
  mediaId?: null | string; // 素材的媒体编号
  musicUrl?: null | string; // 音乐链接
  name?: null | string; // 素材名称
  thumbMediaId?: null | string; // 缩略图的媒体编号
  thumbMediaUrl?: null | string; // 缩略图地址
  title?: null | string; // 标题
  type: ReplyType; // 消息类型
  url?: null | string; // 素材地址
}

/** 利用旧的 reply[accountId, type] 初始化新的 Reply */
export function createEmptyReply(old: Ref<Reply> | Reply): Reply {
  return {
    accountId: unref(old).accountId,
    articles: [],
    content: null,
    description: null,
    hqMusicUrl: null,
    introduction: null,
    mediaId: null,
    musicUrl: null,
    name: null,
    thumbMediaId: null,
    thumbMediaUrl: null,
    title: null,
    type: unref(old).type,
    url: null,
  };
}
