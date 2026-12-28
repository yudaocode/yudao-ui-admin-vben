/** 回复类型枚举 */
export enum ReplyType {
  Image = 'image', // 图片消息
  Music = 'music', // 音乐消息
  News = 'news', // 图文消息
  Text = 'text', // 文本消息
  Video = 'video', // 视频消息
  Voice = 'voice', // 语音消息
}

/** 图文类型枚举 */
export enum NewsType {
  Draft = '2', // 草稿箱图文
  Published = '1', // 已发布图文
}

/** 回复素材类型枚举 */
export enum ReplyMaterialType {
  Image = 'image', // 图片
  News = 'news', // 图文
  Video = 'video', // 视频
  Voice = 'voice', // 语音
}

/** 微信消息类型枚举 */
export enum MpMsgType {
  Event = 'event', // 事件推送
  Image = 'image', // 图片消息
  Link = 'link', // 链接消息
  Location = 'location', // 地理位置消息
  Music = 'music', // 音乐消息
  News = 'news', // 图文消息
  ShortVideo = 'shortvideo', // 短视频消息
  Text = 'text', // 文本消息
  Video = 'video', // 视频消息
  Voice = 'voice', // 语音消息
}

/** 自动回复消息类型枚举 */
export enum AutoReplyMsgType {
  Follow = 1, // 关注时回复
  Message = 2, // 消息回复
  Keyword = 3, // 关键词回复
}

/** 消息类型枚举 */
export enum MessageType {
  IMAGE = 'image', // 图片消息
  MPNEWS = 'mpnews', // 公众号图文消息
  MUSIC = 'music', // 音乐消息
  NEWS = 'news', // 图文消息
  TEXT = 'text', // 文本消息
  VIDEO = 'video', // 视频消息
  VOICE = 'voice', // 语音消息
  WXCARD = 'wxcard', // 卡券消息
}

/** 素材类型枚举（取值为字符串） */
export enum MaterialType {
  IMAGE = 'image', // 图片
  VOICE = 'voice', // 语音
  VIDEO = 'video', // 视频
  THUMB = 'thumb', // 缩略图
}

/** 菜单类型枚举（取值来自 WxConsts.MenuButtonType） */
export enum MenuType {
  ARTICLE_VIEW_LIMITED = 'article_view_limited', // 跳转图文消息
  CLICK = 'click', // 点击推事件
  LOCATION_SELECT = 'location_select', // 发送位置
  MEDIA_ID = 'media_id', // 下发消息
  MINIPROGRAM = 'miniprogram', // 小程序
  PIC_PHOTO_OR_ALBUM = 'pic_photo_or_album', // 拍照或者相册发图
  PIC_SYSPHOTO = 'pic_sysphoto', // 系统拍照发图
  PIC_WEIXIN = 'pic_weixin', // 微信相册发图
  SCANCODE_PUSH = 'scancode_push', // 扫码推事件
  SCANCODE_WAITMSG = 'scancode_waitmsg', // 扫码带提示
  VIEW = 'view', // 跳转 URL
  VIEW_LIMITED = 'view_limited', // 跳转图文消息URL
}

export const RequestMessageTypes = new Set([
  'image',
  'link',
  'location',
  'shortvideo',
  'text',
  'video',
  'voice',
]); // 允许选择的请求消息类型
