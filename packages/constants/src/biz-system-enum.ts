// ========== COMMON 模块 ==========
/** 全局通用状态枚举 */
export const CommonStatusEnum = {
  ENABLE: 0, // 开启
  DISABLE: 1, // 禁用
};

/** 全局用户类型枚举 */
export const UserTypeEnum = {
  MEMBER: 1, // 会员
  ADMIN: 2, // 管理员
};

// ========== SYSTEM 模块 ==========
/**
 * 菜单的类型枚举
 */
export const SystemMenuTypeEnum = {
  DIR: 1, // 目录
  MENU: 2, // 菜单
  BUTTON: 3, // 按钮
};

/**
 * 数据权限的范围枚举
 */
export const SystemDataScopeEnum = {
  ALL: 1, // 全部数据权限
  DEPT_CUSTOM: 2, // 指定部门数据权限
  DEPT_ONLY: 3, // 部门数据权限
  DEPT_AND_CHILD: 4, // 部门及以下数据权限
  DEPT_SELF: 5, // 仅本人数据权限
};

/**
 * 用户的社交平台的类型枚举
 */
export const SystemUserSocialTypeEnum = {
  DINGTALK: {
    title: '钉钉',
    type: 20,
    source: 'dingtalk',
    img: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#1677ff"/><path fill="#fff" d="M7 8.5 30 13c1.6.3 2 1.4 1.2 2.8l-5.5 9.1h3L17 35l2.5-8H16l2-4.1-5.2-1.1c-1.8-.4-2.7-1.7-3-3.6l10.8 1.3-11-4.3C8 14.5 7 12.6 7 8.5Z"/></svg>',
    )}`,
  }, // 钉钉
  WECHAT_ENTERPRISE: {
    title: '企业微信',
    type: 30,
    source: 'wechat_enterprise',
    img: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="#146ee8"/><path fill="#fff" d="M17 8C10.9 8 6 12 6 17c0 2.8 1.5 5.2 4 6.9L9 28l4.6-2.5L17 26c6.1 0 11-4 11-9S23.1 8 17 8Z"/><path fill="#23d59a" d="M25 16c5 0 9 3.3 9 7.5 0 2.3-1.2 4.3-3.3 5.7l.8 3.4-3.9-2a11 11 0 0 1-2.6.4c-5 0-9-3.4-9-7.5s4-7.5 9-7.5Z"/><path fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m21 23.5 2.7 2.6 5.4-5.4"/></svg>',
    )}`,
  }, // 企业微信
};

/**
 * 用户性别枚举
 */
export const SystemUserSexEnum = {
  UNKNOWN: 0, // 未知
  MALE: 1, // 男
  FEMALE: 2, // 女
};

/**
 * 地区选择器层级枚举
 */
export const AreaLevelEnum = {
  PROVINCE: 1, // 省
  CITY: 2, // 市
  DISTRICT: 3, // 区
} as const;

// ========== 登录 ==========
/**
 * 扫码登录状态枚举
 */
export enum AuthQrcodeStatusEnum {
  WAITING = 0, // 等待手机确认
  CONFIRMED = 1, // 手机已确认，等待电脑领取
}
