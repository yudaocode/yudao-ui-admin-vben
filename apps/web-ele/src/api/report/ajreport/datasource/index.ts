import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

/** AJ 数据源 Response VO */
export interface AjDataSourceRespVO {
  id?: number; // 编号，精简列表不返回
  code: string; // 数据源编码，唯一，创建后不可改；数据集通过 sourceCode 引用
  name: string; // 数据源名称
  description?: string; // 数据源描述
  type: string; // 数据源类型，取值见 type-list 的 type，创建后不可改
  config?: string; // 连接配置 JSON 字符串，分页不返回
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  createTime?: Date; // 创建时间
  updateTime?: Date; // 更新时间
  version?: number; // 乐观锁版本号，修改时必须带回
}

/** AJ 数据源新增/修改 Request VO */
export interface AjDataSourceSaveReqVO {
  id?: number; // 编号，修改时必填
  code: string; // 数据源编码，唯一，创建后不可改
  name: string; // 数据源名称
  description?: string; // 数据源描述
  type: string; // 数据源类型，取值见 type-list 的 type，创建后不可改
  config?: string; // 连接配置 JSON 字符串
  status?: number; // 状态，参见 CommonStatusEnum 枚举
  version?: number; // 乐观锁版本号，修改时必须带回
}

/** AJ 数据源分页 Request VO */
export interface AjDataSourcePageReqVO extends PageParam {
  code?: string; // 数据源编码，模糊匹配
  name?: string; // 数据源名称，模糊匹配
  type?: string; // 数据源类型，参见 AjDataSourceTypeEnum 枚举
}

/** AJ 数据源测试连接 Request VO：只按提交的类型、配置测试，口令按提交的值测试（不读库里的口令） */
export interface AjDataSourceTestReqVO {
  type: string; // 数据源类型，参见 AjDataSourceTypeEnum 枚举
  config: string; // 连接配置 JSON 字符串
}

/** 数据源类型的连接表单定义 Response VO：前端只按 type 取 fields；类型下拉、名称取字典 report_aj_data_source_type */
export interface AjDataSourceTypeRespVO {
  type: string; // 数据源类型，参见 AjDataSourceTypeEnum 枚举
  fields: {
    name: string; // 在 config 里的键名
    label: string; // 显示名
    required: boolean; // 是否必填
    placeholder?: string; // 输入提示
    inputType?: 'password' | 'select' | 'text' | 'textarea'; // 输入框类型
    options?: Array<{ label: string; value: string }>; // 下拉选项
    defaultValue?: string; // 默认值
  }[]; // 连接表单的字段
}

/** 查询 AJ 数据源分页 */
export function getDataSourcePage(params: AjDataSourcePageReqVO) {
  return requestClient.get<PageResult<AjDataSourceRespVO>>(
    '/report/aj/data-source/page',
    { params },
  );
}

/** 查询 AJ 数据源详情 */
export function getDataSource(id: number) {
  return requestClient.get<AjDataSourceRespVO>(
    `/report/aj/data-source/get?id=${id}`,
  );
}

/** 新增 AJ 数据源 */
export function createDataSource(data: AjDataSourceSaveReqVO) {
  return requestClient.post<number>('/report/aj/data-source/create', data);
}

/** 修改 AJ 数据源 */
export function updateDataSource(data: AjDataSourceSaveReqVO) {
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
  return requestClient.get<AjDataSourceRespVO[]>(
    '/report/aj/data-source/simple-list',
  );
}

/** 测试 AJ 数据源连接：失败时接口返回错误码，由请求拦截器弹出提示 */
export function testDataSourceConnection(data: AjDataSourceTestReqVO) {
  return requestClient.post<boolean>(
    '/report/aj/data-source/test-connection',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

/** 获得各数据源类型的连接表单定义：返回后端枚举的全部类型，只供新增、修改弹窗按 type 取动态连接字段 */
export function getDataSourceTypeList() {
  return requestClient.get<AjDataSourceTypeRespVO[]>(
    '/report/aj/data-source/type-list',
  );
}
