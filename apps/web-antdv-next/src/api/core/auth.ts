import type { HttpResponse, RequestResponse } from '@vben/request';
import type { AuthPermissionInfo } from '@vben/types';

import type { TenantRespVO } from '#/api/system/tenant';

import { baseRequestClient, requestClient } from '#/api/request';

/** 登录接口参数 */
export interface AuthLoginReqVO {
  password?: string;
  username?: string;
  captchaVerification?: string;
  // 绑定社交登录时，需要传递如下参数
  socialType?: number;
  socialCode?: string;
  socialState?: string;
}

/** 登录接口返回值 */
export interface AuthLoginRespVO {
  accessToken: string;
  refreshToken: string;
  userId: number;
  expiresTime: Date;
}

/** 扫码登录二维码 */
export interface AuthQrcodeCreateRespVO {
  qrcodeId: string;
  secret: string;
  qrContent: string;
  expiresIn: number;
}

/** 扫码登录轮询参数 */
export interface AuthQrcodePollReqVO {
  qrcodeId: string;
  secret: string;
}

/** 扫码登录轮询结果 */
export interface AuthQrcodePollRespVO {
  status: number; // 扫码状态，参见 AuthQrcodeStatusEnum 枚举
  login?: AuthLoginRespVO;
}

/** 手机验证码获取接口参数 */
export interface AuthSmsSendReqVO {
  mobile: string;
  scene: number;
}

/** 手机验证码登录接口参数 */
export interface AuthSmsLoginReqVO {
  mobile: string;
  code: string;
}

/** 注册接口参数 */
export interface AuthRegisterReqVO {
  username: string;
  password: string;
  captchaVerification: string;
}

/** 重置密码接口参数 */
export interface AuthResetPasswordReqVO {
  password: string;
  mobile: string;
  code: string;
}

/** 社交快捷登录接口参数 */
export interface AuthSocialLoginReqVO {
  type: number;
  code: string;
  state: string;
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
export async function loginApi(data: AuthLoginReqVO) {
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
export async function getAuthPermissionInfoApi() {
  return requestClient.get<AuthPermissionInfo>(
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
