import type { HttpResponse, RequestResponse } from '@vben/request';

import type { TenantRespVO } from '#/api/system/tenant';

import { baseRequestClient, requestClient } from '#/api/request';

/** 登录接口参数 */
export interface AuthLoginReqVO {
  password?: string; // 密码
  username?: string; // 账号
  captchaVerification?: string; // 验证码，验证码开启时需要传递
  // 绑定社交登录时，需要传递如下参数
  socialType?: number; // 社交平台的类型，参见 SocialTypeEnum 枚举
  socialCode?: string; // 授权码
  socialState?: string; // state
}

/** 登录接口返回值 */
export interface AuthLoginRespVO {
  accessToken: string; // 访问令牌
  refreshToken: string; // 刷新令牌
  userId: number; // 用户编号
  expiresTime: Date; // 过期时间
}

/** 登录用户的菜单信息 Response VO */
export interface AuthMenuRespVO {
  id: number; // 菜单编号
  parentId: number; // 父菜单 ID
  name: string; // 菜单名称
  path?: string; // 路由地址，仅菜单类型为菜单或者目录时返回
  component?: string; // 组件路径，仅菜单类型为菜单时返回
  componentName?: string; // 组件名
  icon?: string; // 菜单图标，仅菜单类型为菜单或者目录时返回
  visible: boolean; // 是否可见
  keepAlive: boolean; // 是否缓存
  alwaysShow?: boolean; // 是否总是显示
  children?: AuthMenuRespVO[]; // 子菜单
}

/** 登录用户的权限信息 Response VO，额外包括用户信息和角色列表 */
export interface AuthPermissionInfoRespVO {
  user: {
    avatar: string; // 用户头像
    deptId: number; // 部门编号
    email?: string; // 用户邮箱
    id: number; // 用户编号
    nickname: string; // 用户昵称
    username: string; // 用户账号
  }; // 用户信息
  roles: string[]; // 角色标识数组
  permissions: string[]; // 操作权限数组
  menus: AuthMenuRespVO[]; // 菜单树
}

/** 扫码登录二维码 */
export interface AuthQrcodeCreateRespVO {
  qrcodeId: string; // 二维码编号
  secret: string; // 电脑领取凭证
  qrContent: string; // 二维码内容，不含领取凭证
  expiresIn: number; // 有效期，单位：秒
}

/** 扫码登录轮询参数 */
export interface AuthQrcodePollReqVO {
  qrcodeId: string; // 二维码编号
  secret: string; // 生成二维码时获得的领取凭证
}

/** 扫码登录轮询结果 */
export interface AuthQrcodePollRespVO {
  status: number; // 扫码状态，参见 AuthQrcodeStatusEnum 枚举
  login?: AuthLoginRespVO; // 电脑独立登录结果，仅确认成功时返回
}

/** 手机验证码获取接口参数 */
export interface AuthSmsSendReqVO {
  mobile: string; // 手机号
  scene: number; // 短信场景，参见 SmsSceneEnum 枚举
}

/** 手机验证码登录接口参数 */
export interface AuthSmsLoginReqVO {
  mobile: string; // 手机号
  code: string; // 短信验证码
}

/** 注册接口参数 */
export interface AuthRegisterReqVO {
  username: string; // 用户账号
  password: string; // 密码
  captchaVerification: string; // 验证码，验证码开启时需要传递
}

/** 重置密码接口参数 */
export interface AuthResetPasswordReqVO {
  password: string; // 密码
  mobile: string; // 手机号
  code: string; // 手机短信验证码
}

/** 社交快捷登录接口参数 */
export interface AuthSocialLoginReqVO {
  type: number; // 社交平台的类型，参见 SocialTypeEnum 枚举
  code: string; // 授权码
  state: string; // state
}

/** 行为验证码响应，AJ-Captcha 的 ResponseModel，不经过 CommonResult 包装 */
export interface CaptchaResult {
  repCode: string; // 响应码，0000 表示成功
  repMsg?: string; // 响应信息
  repData?: {
    originalImageBase64?: string; // 底图 Base64
    jigsawImageBase64?: string; // 滑块图 Base64
    secretKey?: string; // 坐标加密密钥
    token?: string; // 验证码令牌
    wordList?: string[]; // 点选文字
    result?: boolean; // 校验结果
    captchaVerification?: string; // 二次校验参数
  }; // 验证码数据
  success: boolean; // 是否成功
}

/** 登录 */
export async function login(data: AuthLoginReqVO) {
  return requestClient.post<AuthLoginRespVO>('/system/auth/login', data, {
    headers: {
      isEncrypt: false,
    },
  });
}

/** 刷新 accessToken */
export async function refreshTokenApi(refreshToken: string) {
  return baseRequestClient.post<RequestResponse<HttpResponse<AuthLoginRespVO>>>(
    `/system/auth/refresh-token?refreshToken=${refreshToken}`,
  );
}

/** 退出登录 */
export async function logoutApi(accessToken: string) {
  return baseRequestClient.post<RequestResponse<HttpResponse<boolean>>>(
    '/system/auth/logout',
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );
}

/** 获取权限信息 */
export async function getAuthPermissionInfo() {
  return requestClient.get<AuthPermissionInfoRespVO | null>(
    '/system/auth/get-permission-info',
    {
      headers: {
        isVisitTenant: false,
      },
    },
  );
}

/** 查询租户精简列表 */
export async function getTenantSimpleList() {
  return requestClient.get<TenantRespVO[]>(`/system/tenant/simple-list`);
}

/** 使用租户域名，获得租户信息 */
export async function getTenantByWebsite(website: string) {
  return requestClient.get<null | TenantRespVO>(
    `/system/tenant/get-by-website?website=${website}`,
  );
}

/** 获取验证码 */
export async function getCaptcha(data: any) {
  return baseRequestClient.post<RequestResponse<CaptchaResult>>(
    '/system/captcha/get',
    data,
  );
}

/** 校验验证码 */
export async function checkCaptcha(data: any) {
  return baseRequestClient.post<RequestResponse<CaptchaResult>>(
    '/system/captcha/check',
    data,
  );
}

/** 获取登录验证码 */
export async function sendSmsCode(data: AuthSmsSendReqVO) {
  return requestClient.post<boolean>('/system/auth/send-sms-code', data);
}

/** 短信验证码登录 */
export async function smsLogin(data: AuthSmsLoginReqVO) {
  return requestClient.post<AuthLoginRespVO>('/system/auth/sms-login', data);
}

/** 注册 */
export async function register(data: AuthRegisterReqVO) {
  return requestClient.post<AuthLoginRespVO>('/system/auth/register', data);
}

/** 通过短信重置密码 */
export async function smsResetPassword(data: AuthResetPasswordReqVO) {
  return requestClient.post<boolean>('/system/auth/reset-password', data);
}

/** 社交授权的跳转 */
export async function socialAuthRedirect(type: number, redirectUri: string) {
  return requestClient.get<string>('/system/auth/social-auth-redirect', {
    params: {
      type,
      redirectUri,
    },
  });
}

/** 社交快捷登录 */
export async function socialLogin(data: AuthSocialLoginReqVO) {
  return requestClient.post<AuthLoginRespVO>('/system/auth/social-login', data);
}

/** 生成扫码登录二维码 */
export async function createQrcode() {
  return requestClient.post<AuthQrcodeCreateRespVO>(
    '/system/auth/create-qrcode',
    undefined,
    { headers: { isToken: false, isVisitTenant: false } },
  );
}

/** 轮询并领取扫码登录结果 */
export async function pollQrcode(data: AuthQrcodePollReqVO) {
  return requestClient.post<AuthQrcodePollRespVO>(
    '/system/auth/qrcode-login',
    data,
    { headers: { isToken: false, isVisitTenant: false } },
  );
}
