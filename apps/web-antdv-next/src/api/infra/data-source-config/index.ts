import { requestClient } from '#/api/request';

/** 数据源配置创建/修改 Request VO */
export interface DataSourceConfigSaveReqVO {
  id?: number; // 主键编号
  name: string; // 数据源名称
  url: string; // 数据源连接
  username: string; // 用户名
  password: string; // 密码
}

/** 数据源配置 Response VO */
export interface DataSourceConfigRespVO {
  id: number; // 主键编号
  name: string; // 数据源名称
  url: string; // 数据源连接
  username: string; // 用户名
  createTime: Date; // 创建时间
}

/** 获得数据源配置列表 */
export function getDataSourceConfigList() {
  return requestClient.get<DataSourceConfigRespVO[]>(
    '/infra/data-source-config/list',
  );
}

/** 获得数据源配置 */
export function getDataSourceConfig(id: number) {
  return requestClient.get<DataSourceConfigRespVO>(
    `/infra/data-source-config/get?id=${id}`,
  );
}

/** 创建数据源配置 */
export function createDataSourceConfig(data: DataSourceConfigSaveReqVO) {
  return requestClient.post<number>('/infra/data-source-config/create', data);
}

/** 更新数据源配置 */
export function updateDataSourceConfig(data: DataSourceConfigSaveReqVO) {
  return requestClient.put<boolean>('/infra/data-source-config/update', data);
}

/** 删除数据源配置 */
export function deleteDataSourceConfig(id: number) {
  return requestClient.delete<boolean>(
    `/infra/data-source-config/delete?id=${id}`,
  );
}

/** 批量删除数据源配置 */
export function deleteDataSourceConfigList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/infra/data-source-config/delete-list?ids=${ids.join(',')}`,
  );
}
