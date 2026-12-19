import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

/** OAuth2 访问令牌分页 Request VO */
export interface OAuth2AccessTokenPageReqVO extends PageParam {
  userId?: number; // 用户编号
  userType?: number; // 用户类型，参见 UserTypeEnum 枚举
  clientId?: string; // 客户端编号
}

/** OAuth2 访问令牌 Response VO */
export interface OAuth2AccessTokenRespVO {
  id: number; // 编号
  accessToken: string; // 访问令牌
  refreshToken: string; // 刷新令牌
  userId: number; // 用户编号
  userType: number; // 用户类型，参见 UserTypeEnum 枚举
  clientId: string; // 客户端编号
  createTime: Date; // 创建时间
  expiresTime: Date; // 过期时间
}

/** 查询访问令牌分页 */
export function getOAuth2TokenPage(params: OAuth2AccessTokenPageReqVO) {
  return requestClient.get<PageResult<OAuth2AccessTokenRespVO>>(
    '/system/oauth2-token/page',
    {
      params,
    },
  );
}

/** 删除访问令牌 */
export function deleteOAuth2Token(accessToken: string) {
  return requestClient.delete<boolean>(
    `/system/oauth2-token/delete?accessToken=${accessToken}`,
  );
}

/** 批量删除访问令牌 */
export function deleteOAuth2TokenList(accessTokens: string[]) {
  return requestClient.delete<boolean>(
    `/system/oauth2-token/delete-list?accessTokens=${accessTokens.join(',')}`,
  );
}
