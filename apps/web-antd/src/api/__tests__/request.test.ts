import type { AxiosResponse, InternalAxiosRequestConfig } from '@vben/request';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { refreshTokenApi } from '../core';
import { requestClient } from '../request';

const accessStore = vi.hoisted(() => {
  const store = {
    accessToken: 'old-token',
    isAccessChecked: true,
    refreshToken: 'refresh-token',
    setAccessToken: (token: string) => {
      store.accessToken = token;
    },
    setLoginExpired: () => {},
    tenantId: undefined,
    visitTenantId: undefined,
  };
  return store;
});
const messageError = vi.hoisted(() => vi.fn());

vi.mock('@vben/hooks', () => ({
  isTenantEnable: () => false,
  useAppConfig: () => ({ apiURL: '/admin-api' }),
}));
vi.mock('@vben/locales', () => ({
  $t: (key: string) => key,
  i18n: { global: { locale: { value: 'zh-CN' } } },
}));
vi.mock('@vben/preferences', () => ({
  preferences: {
    app: {
      enableRefreshToken: true,
      locale: 'zh-CN',
      loginExpiredMode: 'page',
    },
  },
}));
vi.mock('@vben/stores', () => ({ useAccessStore: () => accessStore }));
vi.mock('@vben/utils', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@vben/utils')>()),
  createApiEncrypt: () => ({
    decryptResponse: (data: string) => data,
    encryptRequest: (data: unknown) => data,
    getEncryptHeader: () => 'X-Api-Encrypt',
  }),
}));
vi.mock('ant-design-vue', () => ({ message: { error: messageError } }));
vi.mock('#/store', () => ({ useAuthStore: () => ({ logout: vi.fn() }) }));
vi.mock('../core', () => ({ refreshTokenApi: vi.fn() }));

type MockResponse = { body: string; headers: Record<string, string> };

const JSON_UTF8 = 'application/json;charset=UTF-8';
const adapter = vi.fn();

function mockResponses(...responses: MockResponse[]) {
  for (const { body, headers } of responses) {
    adapter.mockImplementationOnce(
      async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => ({
        config,
        data: new Blob([body], { type: headers['content-type'] }),
        headers,
        status: 200,
        statusText: 'OK',
      }),
    );
  }
}

async function downloadText() {
  const blob = await requestClient.download('/infra/file/export');
  expect(blob).toBeInstanceOf(Blob);
  return blob.text();
}

describe('download json response', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adapter.mockReset();
    accessStore.accessToken = 'old-token';
    requestClient.instance.defaults.adapter = adapter;
  });

  it('keeps json with charset as original bytes', async () => {
    const body = '{\n  "name": "demo"\n}';
    mockResponses({ body, headers: { 'content-type': JSON_UTF8 } });

    await expect(downloadText()).resolves.toBe(body);
    expect(messageError).not.toHaveBeenCalled();
  });

  it('keeps json with business code field', async () => {
    const body = '{"code":1,"name":"demo"}';
    mockResponses({ body, headers: { 'content-type': 'application/json' } });

    await expect(downloadText()).resolves.toBe(body);
  });

  it('keeps json file with only numeric code', async () => {
    const body = '{"code":123}';
    mockResponses({ body, headers: { 'content-type': JSON_UTF8 } });

    await expect(downloadText()).resolves.toBe(body);
    expect(messageError).not.toHaveBeenCalled();
  });

  it('keeps explicit attachment even if it looks like a failure', async () => {
    const body = '{"code":500,"msg":"demo"}';
    mockResponses({
      body,
      headers: {
        'content-disposition': 'attachment;filename=result.json',
        'content-type': JSON_UTF8,
      },
    });

    await expect(downloadText()).resolves.toBe(body);
  });

  it('refreshes token on 401 and replays the download', async () => {
    vi.mocked(refreshTokenApi).mockResolvedValue({
      data: { data: { accessToken: 'new-token' } },
    } as any);
    mockResponses(
      {
        body: '{"code":401,"msg":"账号未登录"}',
        headers: { 'content-type': JSON_UTF8 },
      },
      { body: 'file', headers: { 'content-type': 'application/octet-stream' } },
    );

    await expect(downloadText()).resolves.toBe('file');
    expect(refreshTokenApi).toHaveBeenCalledWith('refresh-token');
    expect(adapter.mock.calls[1]?.[0].headers.Authorization).toBe(
      'Bearer new-token',
    );
    expect(messageError).not.toHaveBeenCalled();
  });

  it.each([
    ['{"code":500,"msg":"系统异常"}'],
    ['{"code":1002000000,"msg":"导出失败","data":null}'],
  ])('rejects failure result %s with message', async (body) => {
    mockResponses({ body, headers: { 'content-type': JSON_UTF8 } });

    await expect(downloadText()).rejects.toBeTruthy();
    expect(messageError).toHaveBeenCalledWith(JSON.parse(body).msg);
  });

  it('rejects canceled download without message', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      requestClient.download('/infra/file/export', {
        signal: controller.signal,
      }),
    ).rejects.toMatchObject({ name: 'CanceledError' });
    expect(adapter).not.toHaveBeenCalled();
    expect(messageError).not.toHaveBeenCalled();
  });
});
