/** 数据集权限码 */
export const AJ_DATA_SET_PERMISSION = {
  QUERY: 'report:aj:data-set:query',
  CREATE: 'report:aj:data-set:create',
  UPDATE: 'report:aj:data-set:update',
  DELETE: 'report:aj:data-set:delete',
  COPY: 'report:aj:data-set:copy',
  SCRIPT: 'report:aj:data-set:script', // 脚本权限：JS 校验规则、JS/Groovy 数据转换
} as const;

/** 数据集类型取值，与后端 AjDataSetTypeEnum 一致 */
export const AJ_DATA_SET_TYPE = { SQL: 'sql', HTTP: 'http' } as const;

/** 数据源的执行方式，与后端 AjDataSourceTypeEnum.Family 一致：数据集表单按它切换查询写法、参数说明 */
export const AJ_DATA_SOURCE_FAMILY = {
  JDBC: 'jdbc',
  HTTP: 'http',
  MONGODB: 'mongodb',
  REDIS: 'redis',
} as const;

export type AjDataSourceFamily =
  (typeof AJ_DATA_SOURCE_FAMILY)[keyof typeof AJ_DATA_SOURCE_FAMILY];

/** 数据转换类型取值，与后端 AjDataSetTransformTypeEnum 一致；js、javaBean 是脚本，需要脚本权限 */
export const AJ_TRANSFORM_TYPE = {
  JS: 'js',
  GROOVY: 'javaBean',
  DICT: 'dict',
} as const;

/** 数据转换的执行阶段，对应后端 AjDataSetTransformStageEnum；空按后置 */
export const AJ_TRANSFORM_STAGE = { BEFORE: 'before', AFTER: 'after' } as const;

/** 属于脚本的转换类型 */
export const AJ_SCRIPT_TRANSFORM_TYPES: string[] = [
  AJ_TRANSFORM_TYPE.JS,
  AJ_TRANSFORM_TYPE.GROOVY,
];

/** 数据集结果缓存时长上限（秒），同后端 AjDataSetSaveReqVO.CACHE_TIME_MAX */
export const AJ_DATA_SET_CACHE_TIME_MAX = 86_400;

/** 分页参数名：数据集里带这两个参数时名称不可改 */
export const AJ_PAGE_PARAM_NAMES = new Set(['pageNo', 'pageSize']);

/** 查询内容长度上限，同后端 AjDataSetSaveReqVO.QUERY_MAX_LENGTH */
export const AJ_QUERY_MAX_LENGTH = 21_845;

/** 结果样例长度上限，同后端 AjDataSetSaveReqVO.SAMPLE_RESULT_MAX_LENGTH */
export const AJ_SAMPLE_RESULT_MAX_LENGTH = 262_144;

/** 参数校验规则长度上限 */
export const AJ_VALIDATION_SCRIPT_MAX_LENGTH = 2048;

/** 数据转换内容长度上限 */
export const AJ_TRANSFORM_SCRIPT_MAX_LENGTH = 10_800;
