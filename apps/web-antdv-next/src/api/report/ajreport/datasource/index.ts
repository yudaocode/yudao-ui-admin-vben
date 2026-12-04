import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

export namespace ReportAjDataSourceApi {
  /** AJ 数据源 */
  export interface DataSource {
    id?: number;
    code: string; // 数据源编码，唯一，创建后不可改；数据集通过 sourceCode 引用
    name: string;
    description?: string;
    type: string; // 数据源类型，取值见 type-list 的 type，创建后不可改
    /**
     * 连接配置 JSON 字符串，键名即 type-list 里字段的 name
     *
     * 响应里 password 一律为空串（修改时重新输入）；HTTP 数据源第三方鉴权 auth 的 header、body 同 password
     */
    config?: string;
    status?: number; // 状态，参见 CommonStatusEnum 枚举
    createTime?: Date;
    updateTime?: Date;
    version?: number; // 乐观锁版本号，修改时必须带回
  }

  /** 测试连接请求：只按提交的类型、配置测试，口令按提交的值测试（不读库里的口令） */
  export interface TestConnectionReq {
    type: string;
    config: string;
  }

  /** 数据源类型的连接表单：单个字段 */
  export interface TypeField {
    name: string; // 在 config 里的键名
    label: string;
    required: boolean;
    placeholder?: string;
    inputType?: 'password' | 'select' | 'text' | 'textarea';
    options?: Array<{ label: string; value: string }>;
    defaultValue?: string;
  }

  /** 数据源类型的连接表单定义：前端只按 type 取 fields；类型下拉、名称取字典 report_aj_data_source_type */
  export interface Type {
    type: string;
    fields: TypeField[];
  }
}

/** 查询 AJ 数据源分页 */
export function getDataSourcePage(params: PageParam) {
  return requestClient.get<PageResult<ReportAjDataSourceApi.DataSource>>(
    '/report/aj/data-source/page',
    { params },
  );
}

/** 查询 AJ 数据源详情 */
export function getDataSource(id: number) {
  return requestClient.get<ReportAjDataSourceApi.DataSource>(
    `/report/aj/data-source/get?id=${id}`,
  );
}

/** 新增 AJ 数据源 */
export function createDataSource(data: ReportAjDataSourceApi.DataSource) {
  return requestClient.post<number>('/report/aj/data-source/create', data);
}

/** 修改 AJ 数据源 */
export function updateDataSource(data: ReportAjDataSourceApi.DataSource) {
  return requestClient.put<boolean>('/report/aj/data-source/update', data);
}

/** 删除 AJ 数据源 */
export function deleteDataSource(id: number) {
  return requestClient.delete<boolean>(
    `/report/aj/data-source/delete?id=${id}`,
  );
}

/** 批量删除 AJ 数据源 */
export function deleteDataSourceList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/report/aj/data-source/delete-list?ids=${ids.join(',')}`,
  );
}

/** 获得 AJ 数据源精简列表：只返回开启、且类型可用的数据源，只含 code、name、type */
export function getSimpleDataSourceList() {
  return requestClient.get<ReportAjDataSourceApi.DataSource[]>(
    '/report/aj/data-source/simple-list',
  );
}

/** 测试 AJ 数据源连接：失败时接口返回错误码，由请求拦截器弹出提示 */
export function testDataSourceConnection(
  data: ReportAjDataSourceApi.TestConnectionReq,
) {
  return requestClient.post<boolean>(
    '/report/aj/data-source/test-connection',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

/** 获得各数据源类型的连接表单定义：返回后端枚举的全部类型，只供新增、修改弹窗按 type 取动态连接字段 */
export function getDataSourceTypeList() {
  return requestClient.get<ReportAjDataSourceApi.Type[]>(
    '/report/aj/data-source/type-list',
  );
}
