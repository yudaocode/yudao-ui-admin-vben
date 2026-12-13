import type {
  AjDataSetParam,
  AjDataSetTransform,
} from '#/api/report/ajreport/data-set';

import { AJ_MONACO_MODE } from '@vben/plugins/ajreport/components';

/**
 * AJ 数据集页面用到的常量、类型：只在数据集作用域内使用
 *
 * 数据集类型、数据转换类型的下拉和展示走字典（DICT_TYPE.REPORT_AJ_DATA_SET_TYPE 等），这里只保留页面分支判断用到的取值
 */

/** 参数行：nameLocked 表示分页参数名不可改，仅前端使用，提交时去掉 */
export type ParamRow = AjDataSetParam & { nameLocked?: boolean };
/** 转换行：key 仅用于列表渲染，提交时去掉 */
export type TransformRow = AjDataSetTransform & { key: number };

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

/** 编码类字段允许的字符：英文字母、数字、下划线 */
export const AJ_CODE_PATTERN = /^\w+$/;

/** 经 HTTP 请求执行的数据源类型，与后端 AjDataSourceTypeEnum 的 Family.HTTP 一致 */
const AJ_HTTP_DATA_SOURCE_TYPES = new Set(['elasticsearch_sql', 'http']);
/** MongoDB 数据源类型，与后端 AjDataSourceTypeEnum 的 Family.MONGODB 一致 */
const AJ_MONGODB_DATA_SOURCE_TYPES = new Set(['mongodb']);
/** Redis 数据源类型，与后端 AjDataSourceTypeEnum 的 Family.REDIS 一致 */
const AJ_REDIS_DATA_SOURCE_TYPES = new Set(['redis']);

/** 数据源的执行方式，与后端 AjDataSourceTypeEnum.Family 一致：数据集表单按它切换查询写法、参数说明 */
export const AJ_DATA_SOURCE_FAMILY = {
  JDBC: 'jdbc',
  HTTP: 'http',
  MONGODB: 'mongodb',
  REDIS: 'redis',
} as const;
export type AjDataSourceFamily =
  (typeof AJ_DATA_SOURCE_FAMILY)[keyof typeof AJ_DATA_SOURCE_FAMILY];

/** 数据源类型转执行方式；数据源精简列表只返回后端支持的类型，其余类型都是关系型数据库 */
export function getDataSourceFamily(
  type?: string,
): AjDataSourceFamily | undefined {
  if (!type) {
    return undefined;
  }
  if (AJ_MONGODB_DATA_SOURCE_TYPES.has(type)) {
    return AJ_DATA_SOURCE_FAMILY.MONGODB;
  }
  if (AJ_REDIS_DATA_SOURCE_TYPES.has(type)) {
    return AJ_DATA_SOURCE_FAMILY.REDIS;
  }
  return AJ_HTTP_DATA_SOURCE_TYPES.has(type)
    ? AJ_DATA_SOURCE_FAMILY.HTTP
    : AJ_DATA_SOURCE_FAMILY.JDBC;
}

/** MongoDB 数据集的查询配置示例 */
export const AJ_MONGODB_QUERY_EXAMPLE = `{
  "collection": "orders",
  "filter": { "status": "\${status}" },
  "projection": { "_id": 0 },
  "sort": { "createTime": -1 },
  "limit": 100
}`;
/** Redis 数据集的查询配置示例 */
export const AJ_REDIS_QUERY_EXAMPLE = `{
  "dataType": "hash",
  "key": "report:sales:\${month}"
}`;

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

/**
 * 代码编辑器（AjMonacoEditor）的模式：Monaco 语言 id，同 @vben/plugins/ajreport/components 的 AJ_MONACO_MODE；
 * MongoDB、Redis 的查询配置可能是 AJ 的宽松写法（单引号、键不带引号、${参数}），用 JAVASCRIPT 只做语法高亮、不校验
 */
export const AJ_EDITOR_MODE = AJ_MONACO_MODE;

/** 脚本转换的编辑器模式、弹窗标题（Groovy 按 Java 编辑） */
export const AJ_SCRIPT_TRANSFORM_EDITOR: Record<
  string,
  { mode: string; title: string }
> = {
  [AJ_TRANSFORM_TYPE.JS]: { mode: AJ_EDITOR_MODE.JAVASCRIPT, title: 'JS 脚本' },
  [AJ_TRANSFORM_TYPE.GROOVY]: { mode: AJ_EDITOR_MODE.JAVA, title: 'Java 脚本' },
};

/**
 * 参数数据类型：允许手工输入其他类型
 *
 * sql：校验脚本的返回值作为 SQL 片段拼入，其余类型的参数值只作为绑定值；带校验规则的参数改为或改离 sql 需要脚本权限
 */
export const AJ_PARAM_TYPE_OPTIONS = [
  { label: 'int', value: 'int' },
  { label: 'sql（脚本返回 SQL 片段）', value: 'sql' },
];

/** 数据集结果缓存时长上限（秒），同后端 AjDataSetSaveReqVO.CACHE_TIME_MAX */
export const AJ_DATA_SET_CACHE_TIME_MAX = 86_400;

/** 分页参数名：数据集里带这两个参数时名称不可改 */
export const AJ_PAGE_PARAM_NAMES = new Set(['pageNo', 'pageSize']);

/** HTTP 数据集的请求方法（后端按 HttpMethod 接受其他方法，例如导入的定义） */
export const AJ_HTTP_METHOD_OPTIONS = [
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'DELETE', value: 'DELETE' },
];

/** 查询内容长度上限，同后端 AjDataSetSaveReqVO.QUERY_MAX_LENGTH */
export const AJ_QUERY_MAX_LENGTH = 21_845;
/** 结果样例长度上限，同后端 AjDataSetSaveReqVO.SAMPLE_RESULT_MAX_LENGTH */
export const AJ_SAMPLE_RESULT_MAX_LENGTH = 262_144;
/** 结果样例超长时，单个文本值截短到的长度 */
export const AJ_SAMPLE_RESULT_MAX_TEXT = 200;
/** 参数校验规则长度上限 */
export const AJ_VALIDATION_SCRIPT_MAX_LENGTH = 2048;
/** 数据转换内容长度上限 */
export const AJ_TRANSFORM_SCRIPT_MAX_LENGTH = 10_800;

/**
 * 参数提示的种类，对应后端 AjSqlTemplate 的规则：
 * value：普通参数，绑定为 ? 参数值；fragment：类型为 sql 的参数，校验脚本返回的文本作为 SQL 片段拼入；
 * login：登录用户变量，取数时由服务端写入
 */
export type SqlParamHintKind = 'fragment' | 'login' | 'value';

/** 参数提示 */
export interface SqlParamHint {
  name: string;
  kind: SqlParamHintKind;
  description?: string; // 参数描述
  usage?: string; // 写法说明；为空时按 kind 给出默认说明
}

/** 参数提示种类的简称 */
export const AJ_PARAM_KIND_DETAIL: Record<SqlParamHintKind, string> = {
  value: '值参数',
  fragment: 'SQL 片段 · 需脚本权限',
  login: '登录用户 · 服务端写入',
};

/** 参数提示种类的默认写法说明 */
export const AJ_PARAM_KIND_USAGE: Record<SqlParamHintKind, string> = {
  value: `按值绑定（?），不改变语句结构。字符串写 '\${名}'，数字、in 列表写 \${名}`,
  fragment: `参数类型为 sql 时，校验脚本返回的文本作为 SQL 片段拼入，只有脚本权限能配置；没有校验脚本时仍按值绑定。写在引号外：\${名}`,
  login: `取数时由服务端按当前登录用户写入；匿名分享时为 NULL，单独写 \${名}、'\${名}'、in (\${名}) 时比较不成立；与其他文字混写在引号里时为文本 null`,
};

/** 登录用户变量：SQL 数据集取数时由服务端写入当前管理后台登录用户，同后端 AjDataSetServiceImpl 的 LOGIN_* 常量 */
export const AJ_LOGIN_PARAM_HINTS: SqlParamHint[] = [
  {
    name: 'loginUserId',
    kind: 'login',
    description: '登录用户编号',
    usage: `登录用户编号（数字），写 \${loginUserId}`,
  },
  {
    name: 'loginUsername',
    kind: 'login',
    description: '登录用户账号',
    usage: `登录用户账号，写 '\${loginUsername}'，引号里不要混写其他文字；匿名分享时为 NULL`,
  },
  {
    name: 'loginNickname',
    kind: 'login',
    description: '登录用户昵称',
    usage: `登录用户昵称，写 '\${loginNickname}'，引号里不要混写其他文字；匿名分享时为 NULL`,
  },
  {
    name: 'loginRoleCodes',
    kind: 'login',
    description: '登录用户角色标识',
    usage: `已开启角色的标识列表，写 in (\${loginRoleCodes})；没有角色时为 in (NULL)`,
  },
];

/** 数据源类型未知时的参数写法说明 */
export const AJ_GENERIC_PARAM_USAGE: Record<'fragment' | 'value', string> = {
  value:
    '关系型数据库数据源按值绑定（?）；HTTP 类数据源（如 Elasticsearch SQL）按文本替换',
  fragment:
    '参数类型为 sql 时：关系型数据库数据源把校验脚本返回的文本作为 SQL 片段拼入，只有脚本权限能配置；HTTP 类数据源按文本替换',
};
/** HTTP 类数据源的参数写法说明 */
export const AJ_HTTP_PARAM_USAGE =
  '按文本替换进语句，不绑定、不转义；参数类型为 sql 时同样替换为校验脚本的返回值';

/** 查询编辑器下方的说明：按所选数据源的执行方式 */
export function getQueryEditorTip(family?: AjDataSourceFamily) {
  switch (family) {
    case AJ_DATA_SOURCE_FAMILY.HTTP: {
      return (
        `可插入 \${参数}：所选数据源经 HTTP 请求执行（如 Elasticsearch SQL），参数值按文本替换进语句，不绑定、不转义；` +
        '类型为 sql 的参数同样替换为校验脚本的返回值；不提供登录用户变量'
      );
    }
    case AJ_DATA_SOURCE_FAMILY.JDBC: {
      return (
        `可插入 \${参数}：普通参数按值绑定；类型为 sql 的参数由校验脚本返回 SQL 片段，需脚本权限配置；` +
        `登录用户变量 \${loginUserId}、'\${loginUsername}'、'\${loginNickname}'、in (\${loginRoleCodes}) 由服务端写入；` +
        '标识字段（如超出 JS 安全整数的 BIGINT 编号）在 SQL 里转成文本取数：MySQL 用 CAST(id AS CHAR)，' +
        'Oracle 用 CAST(id AS VARCHAR2(40))；测量、公式字段保持数据库数值'
      );
    }
    case AJ_DATA_SOURCE_FAMILY.MONGODB: {
      return (
        'JSON 查询配置，只读 find：collection 必填，filter、projection、sort 为对象，limit 为正整数；不支持 runCommand、聚合、$where 等脚本。' +
        `参数写在引号里，整体是 "\${参数}" 时按参数值的类型绑定（数字、文本、布尔及其数组），混写时按文本替换；分页时没有 sort 则按 _id 排序`
      );
    }
    case AJ_DATA_SOURCE_FAMILY.REDIS: {
      return (
        'JSON 查询配置，只读单个 key：dataType 为 string、list、hash、set、zset，key 必填，hash 可加 field，zset 可加 reverse。' +
        `key、field 里的 \${参数} 按文本替换；每个值一行，JSON 对象取其字段，否则为 {"value": 值}，hash 行带 field，zset 行带 score`
      );
    }
    default: {
      return (
        `可插入 \${参数}：关系型数据库数据源的普通参数按值绑定，类型为 sql 的参数由校验脚本返回 SQL 片段（需脚本权限配置）；` +
        'HTTP 类数据源（如 Elasticsearch SQL）按文本替换。选择数据源后显示对应说明'
      );
    }
  }
}

/** 关系型数据库数据源的动态 SQL 写法说明（后端 AjSqlTemplate） */
export const AJ_DYNAMIC_SQL_TIP =
  '动态 SQL：第一行写 --#dynamic 开启；--#if 参数（--#if !参数 为没有值）、--#elseif、--#else、--#end ' +
  `按参数有没有值保留对应的 SQL，可嵌套；--#for 项 in 列表参数 join , 按列表每一项重复，循环里的 \${项} 同样按值绑定。` +
  'null、空串、空列表算没有值，0、false 算有值';

/** 关系型数据库数据源的动态 SQL 示例（后端 AjSqlTemplate） */
export const AJ_DYNAMIC_SQL_EXAMPLE = `--#dynamic
select id, status, amount, create_time from t_order
where 1 = 1
--#if status
  and status = \${status}
--#elseif !includeClosed
  and status <> 'closed'
--#end
--#if minAmount
  and amount >= \${minAmount}
--#else
  and amount > 0
--#end
--#if ids
  and id in (
  --#for item in ids join ,
    \${item}
  --#end
  )
--#end`;

/** 关系型数据库数据源的 MyBatis 动态标签说明（后端 AjSqlXmlTemplate，兼容 AJ-Report Pro 模板） */
export const AJ_MYBATIS_SQL_TIP =
  'MyBatis 标签（兼容 AJ-Report Pro 模板）：含 <if>、<where>、<trim>、<choose>、<foreach>、<bind> 或 #{参数} 时按标签展开；' +
  'test 只支持参数、字面量、比较、and/or/not 与 size()、length()、isEmpty()、trim()，不能调用其他方法或类；' +
  '#{参数} 只写参数名或 参数名.属性，原样绑定；不支持 jdbcType、typeHandler 等参数映射选项，逗号后的写法不生效；' +
  `\${参数} 仍按上面的规则绑定，值都不会拼进 SQL；小于号可直接写，也可写 &lt;`;

/** MyBatis 动态标签示例 */
export const AJ_MYBATIS_SQL_EXAMPLE = `select id, status, amount from t_order
<where>
  <if test="status != null and status != ''">and status = #{status}</if>
  <if test="minAmount != null">and amount >= #{minAmount}</if>
  <if test="ids != null and ids.size() > 0">
    and id in <foreach collection="ids" item="id" open="(" separator="," close=")">#{id}</foreach>
  </if>
  <choose>
    <when test="mine == 'yes'">and owner = #{loginUsername}</when>
    <otherwise>and amount > 0</otherwise>
  </choose>
</where>`;

/** 结果缓存说明，同后端 AjDataSetServiceImpl#buildResultCacheKey */
export const AJ_CACHE_TIME_TIP =
  '0 为不缓存。只对关系型数据库数据源、不含 JS/Groovy 脚本的数据集，在后台登录用户取数时生效；' +
  '按租户、登录用户与角色、参数、分页分别缓存，修改数据集或数据源后失效。测试预览、匿名分享不走缓存';

/** HTTP 请求头的输入提示 */
export const AJ_HTTP_HEADER_PLACEHOLDER =
  'JSON，如 {"Content-Type":"application/json"}';
/** HTTP 请求头的默认值 */
export const AJ_DEFAULT_HTTP_HEADER =
  '{"Content-Type":"application/json;charset=UTF-8"}';

/** JS 参数校验规则的初始模板 */
export const AJ_VALIDATION_RULE_TEMPLATE = `function verification(data){\n\t//自定义脚本内容\n\t//可返回true/false单纯校验键入的data正确性\n\t//可返回文本，实时替换,比如当前时间等\n\t//return "2099-01-01 00:00:00";\n\treturn true;\n}`;

/** JS 数据转换脚本的初始模板 */
export const AJ_JS_TRANSFORM_TEMPLATE = `function dataTransform(data){\n\t//自定义脚本内容\n\treturn data;\n}`;

/** Groovy（java 脚本）数据转换脚本的初始模板：实现后端的 AjGroovyHandler，数据行为 Fastjson2 的 JSONObject */
export const AJ_GROOVY_TRANSFORM_TEMPLATE = `package com;

import com.alibaba.fastjson2.JSONObject;
import cn.iocoder.yudao.module.report.framework.ajreport.core.script.AjGroovyHandler;

import java.util.List;

public class DemoGroovyHandler implements AjGroovyHandler {

    @Override
    public List<JSONObject> transform(List<JSONObject> data) {

        return data;
    }
}`;
