import { requestClient } from '#/api/request';

/** OAuth2 授权页的信息 Response VO */
export interface OAuth2OpenAuthorizeInfoRespVO {
  client: {
    logo: string; // 应用图标
    name: string; // 应用名
  }; // 客户端
  scopes: {
    key: string; // scope
    value: boolean; // 是否选中
  }[]; // scope 的选中信息
}

/** 获得授权信息 */
export function getAuthorize(clientId: string) {
  return requestClient.get<OAuth2OpenAuthorizeInfoRespVO>(
    `/system/oauth2/authorize?clientId=${clientId}`,
  );
}

/** 发起授权 */
export function authorize(
  responseType: string,
  clientId: string,
  redirectUri: string,
  state: string,
  autoApprove: boolean,
  checkedScopes: string[],
  uncheckedScopes: string[],
) {
  // 构建 scopes
  const scopes: Record<string, boolean> = {};
  for (const scope of checkedScopes) {
    scopes[scope] = true;
  }
  for (const scope of uncheckedScopes) {
    scopes[scope] = false;
  }

  // 发起请求
  return requestClient.post<string>('/system/oauth2/authorize', null, {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    params: {
      response_type: responseType,
      client_id: clientId,
      redirect_uri: redirectUri,
      state,
      auto_approve: autoApprove,
      scope: JSON.stringify(scopes),
    },
  });
}
