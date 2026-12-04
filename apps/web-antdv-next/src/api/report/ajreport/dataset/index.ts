import type { PageParam, PageResult } from '@vben/request';

import { requestClient } from '#/api/request';

import { AJ_DATA_REQUEST_TIMEOUT } from '../constants';

export namespace ReportAjDataSetApi {
  /** 数据集参数 */
  export interface Param {
    id?: number;
    name: string;
    description?: string;
    type?: string;
    sampleValue?: string;
    required: boolean; // 是否必填
    validationScript?: string; // JS 校验规则脚本，需要 report:aj:data-set:script 权限才能修改
    sort?: number; // 排序，保存时按提交顺序从 1 重新编号
  }

  /** 数据集数据转换 */
  export interface Transform {
    id?: number;
    type: string; // 转换类型：js / javaBean / dict，对应后端 AjDataSetTransformTypeEnum
    transformScript?: string; // 转换脚本：js、javaBean 类型为脚本，dict 类型为 AJ 字段映射 JSON 字符串
    sort?: number; // 排序，保存时按提交顺序从 1 重新编号
    stage?: string; // 执行阶段：before 前置处理（仅 js、javaBean）、after 后置转换（默认），对应后端 AjDataSetTransformStageEnum
  }

  /** 数据集（详情含参数和转换） */
  export interface DataSet {
    id?: number;
    code: string;
    name: string;
    description?: string;
    type: string; // sql / http
    sourceCode?: string; // SQL 类型必填
    query?: string; // SQL 文本；HTTP 类型时为 { apiUrl, method, header, body } 的 JSON 字符串
    sampleResult?: string; // 结果样例 JSON 字符串，只保留第一行
    status?: number; // 状态，参见 CommonStatusEnum 枚举
    cacheTime?: number; // 结果缓存时长（秒），0 或空不缓存
    version?: number; // 乐观锁版本号，修改时必须带回
    params?: Param[]; // 查询参数
    transforms?: Transform[]; // 数据转换
    createTime?: Date;
    updateTime?: Date;
  }

  /** 数据集精简信息（仅开启项） */
  export interface DataSetSimple {
    id: number;
    code: string;
    name: string;
    description?: string;
    type: string;
  }

  /** 按编码获取数据集（设计器用，最少披露） */
  export interface DataSetByCode {
    code: string;
    name: string;
    description?: string;
    type: string;
    sampleFields?: string[];
    dataSetParams?: Pick<
      Param,
      'description' | 'name' | 'required' | 'sampleValue' | 'type'
    >[];
  }

  /** 测试预览请求 */
  export interface TestReq {
    id?: number; // 修改已有数据集时传入：没有脚本权限、脚本未改动时也能测试预览
    type: string;
    sourceCode?: string;
    query?: string;
    params: Param[];
    transforms: Transform[];
  }

  /** 测试预览结果 */
  export interface TestResp extends PageResult<Record<string, any>> {
    columns?: string[]; // SQL 结果集的列名（关系型数据源才有），查询 0 行时也有，用于生成只含字段名的结果样例
  }

  /** 校验参数请求：整行参数提交，作为 JS 校验规则 verification(data) 的入参 */
  export interface VerifyParamReq {
    setCode?: string; // 数据集编码
    name?: string;
    description?: string;
    type?: string;
    sampleValue?: string;
    required?: boolean;
    validationScript: string;
    sort?: number;
  }

  /** 复制数据集请求 */
  export interface CopyReq {
    id: number;
    code: string;
    name: string;
  }

  /** 导入数据集结果 */
  export interface ImportResp {
    createCodes: string[]; // 新建的数据集编码
    existCodes: string[]; // 编码已存在、跳过的数据集编码
  }
}

/** 查询数据集分页 */
export function getDataSetPage(params: PageParam) {
  return requestClient.get<PageResult<ReportAjDataSetApi.DataSet>>(
    '/report/aj/data-set/page',
    { params },
  );
}

/** 查询数据集详情（连同参数、转换） */
export function getDataSet(id: number) {
  return requestClient.get<ReportAjDataSetApi.DataSet>(
    `/report/aj/data-set/get?id=${id}`,
  );
}

/** 新增数据集，返回 id */
export function createDataSet(data: ReportAjDataSetApi.DataSet) {
  return requestClient.post<number>('/report/aj/data-set/create', data);
}

/** 修改数据集 */
export function updateDataSet(data: ReportAjDataSetApi.DataSet) {
  return requestClient.put<boolean>('/report/aj/data-set/update', data);
}

/** 删除数据集 */
export function deleteDataSet(id: number) {
  return requestClient.delete<boolean>(`/report/aj/data-set/delete?id=${id}`);
}

/** 批量删除数据集 */
export function deleteDataSetList(ids: number[]) {
  return requestClient.delete<boolean>(
    `/report/aj/data-set/delete-list?ids=${ids.join(',')}`,
  );
}

/** 复制数据集 */
export function copyDataSet(data: ReportAjDataSetApi.CopyReq) {
  return requestClient.post<number>('/report/aj/data-set/copy', data);
}

/** 测试预览：list 为取数结果行，total 只有分页取数时有值，否则为 0 */
export function testDataSet(data: ReportAjDataSetApi.TestReq) {
  return requestClient.post<ReportAjDataSetApi.TestResp>(
    '/report/aj/data-set/test',
    data,
    { timeout: AJ_DATA_REQUEST_TIMEOUT },
  );
}

/** 校验参数的 JS 规则；通过时返回校验结果（真值或替换后的文本），不通过时返回空 */
export function verifyDataSetParam(data: ReportAjDataSetApi.VerifyParamReq) {
  return requestClient.post<boolean | null | string>(
    '/report/aj/data-set/verify-param',
    data,
  );
}

/** 获得数据集精简列表（仅开启项） */
export function getSimpleDataSetList() {
  return requestClient.get<ReportAjDataSetApi.DataSetSimple[]>(
    '/report/aj/data-set/simple-list',
  );
}

/** 按编码获取数据集（设计器用） */
export function getDataSetByCode(setCode: string) {
  return requestClient.get<ReportAjDataSetApi.DataSetByCode>(
    '/report/aj/data-set/get-by-code',
    { params: { setCode } },
  );
}

/** 导出数据集定义（JSON，同大屏 ZIP 里的 dataset.json），返回 Blob */
export function exportDataSet(ids: number[]) {
  return requestClient.download('/report/aj/data-set/export', {
    params: { ids: ids.join(',') },
  });
}

/** 导入数据集定义（JSON），表单字段 file；编码已存在的跳过 */
export function importDataSet(file: Blob | File) {
  return requestClient.upload<ReportAjDataSetApi.ImportResp>(
    '/report/aj/data-set/import',
    { file },
  );
}
