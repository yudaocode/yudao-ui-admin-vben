<!-- 数据集新增和编辑表单 -->
<script lang="ts" setup>
import type { AjDataSourceFamily } from '@vben/constants';

import type { ParamRow, SqlParamHint, TransformRow } from '../constants';

import type {
  AjDataSetParam,
  AjDataSetRespVO,
  AjDataSetSaveReqVO,
  AjDataSetTransform,
} from '#/api/report/ajreport/data-set';
import type { AjDataSourceRespVO } from '#/api/report/ajreport/data-source';

import { computed, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  AJ_DATA_SET_TYPE,
  AJ_DATA_SOURCE_FAMILY,
  AJ_PAGE_PARAM_NAMES,
  AJ_SAMPLE_RESULT_MAX_LENGTH,
  AJ_TRANSFORM_SCRIPT_MAX_LENGTH,
  AJ_VALIDATION_SCRIPT_MAX_LENGTH,
} from '@vben/constants';
import { AJ_MONACO_MODE } from '@vben/plugins/ajreport/components';

import {
  ElButton,
  ElInput,
  ElMessage,
  ElPopover,
  ElTabPane,
  ElTabs,
} from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createDataSet,
  getDataSet,
  testDataSet,
  updateDataSet,
} from '#/api/report/ajreport/data-set';
import { getSimpleDataSourceList } from '#/api/report/ajreport/data-source';
import { $t } from '#/locales';

import {
  AJ_DEFAULT_HTTP_HEADER,
  AJ_DYNAMIC_SQL_EXAMPLE,
  AJ_DYNAMIC_SQL_TIP,
  AJ_GENERIC_PARAM_USAGE,
  AJ_HTTP_PARAM_USAGE,
  AJ_LOGIN_PARAM_HINTS,
  AJ_MONGODB_QUERY_EXAMPLE,
  AJ_MYBATIS_SQL_EXAMPLE,
  AJ_MYBATIS_SQL_TIP,
  AJ_REDIS_QUERY_EXAMPLE,
  AJ_SAMPLE_RESULT_MAX_TEXT,
  getDataSourceFamily,
  getQueryEditorTip,
} from '../constants';
import { toDataSourceOptions, useFormSchema } from '../data';
import ParamHints from './param-hints.vue';
import ParamTable from './param-table.vue';
import ScriptEditor from './script-editor.vue';
import TransformList from './transform-list.vue';

defineOptions({ name: 'ReportAjDataSetForm' });

const emit = defineEmits<{ success: [] }>();

/** HTTP 数据集请求：保存时合成 query 的 JSON 字符串 */
interface HttpConfig {
  apiUrl: string;
  method: string;
  header: string;
  body: string;
  raw?: string; // 原文：query 不是标准 JSON 对象（AJ 的宽松写法）时按原文编辑、保存，不拆字段
}

const isUpdate = ref(false);
const dataSetType = ref<string>(AJ_DATA_SET_TYPE.SQL); // 数据集类型：打开弹窗时确定，不可改
const isSql = computed(() => dataSetType.value === AJ_DATA_SET_TYPE.SQL);
const title = computed(
  () =>
    `${isUpdate.value ? '编辑' : '新增'}数据集${isSql.value ? '（SQL）' : '（HTTP）'}`,
);

const dataSources = ref<AjDataSourceRespVO[]>([]); // 数据源精简列表（含 type）
const currentSourceCode = ref<string>(); // 当前选择的数据源编码
const currentCode = ref<string>(); // 当前的数据集编码：校验参数规则时提交给脚本
const params = ref<ParamRow[]>([]);
const transforms = ref<TransformRow[]>([]);
const activeTab = ref('params');
const testedConfig = ref<string>(); // 测试通过时实际发出的取数配置（JSON）；保存时须与当前配置一致

const sourceFamily = computed<AjDataSourceFamily | undefined>(() =>
  getDataSourceFamily(
    dataSources.value.find((item) => item.code === currentSourceCode.value)
      ?.type,
  ),
); // 所选数据源的执行方式；未选择、或不在精简列表里（如已停用）时为 undefined，只给通用说明
const isJdbc = computed(
  () => sourceFamily.value === AJ_DATA_SOURCE_FAMILY.JDBC,
);

const queryExample = computed(() => {
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.MONGODB) {
    return AJ_MONGODB_QUERY_EXAMPLE;
  }
  if (sourceFamily.value === AJ_DATA_SOURCE_FAMILY.REDIS) {
    return AJ_REDIS_QUERY_EXAMPLE;
  }
  return undefined;
}); // MongoDB、Redis 数据源的查询配置示例，可能是 AJ 的宽松写法（单引号、键不带引号、${参数}），编辑器用 JavaScript 模式只做高亮、不校验；其余为 undefined，按 SQL 编辑
const queryTip = computed(() => getQueryEditorTip(sourceFamily.value));

/**
 * 查询参数提示：参数表格里的参数（含尚未写进 SQL、尚未保存的），随表格的增删改即时更新。
 * 关系型数据库再加登录用户变量；HTTP 类数据源的参数都按文本替换；数据源类型未知时给通用说明
 */
const sqlParamHints = computed<SqlParamHint[]>(() => {
  const family = sourceFamily.value;
  const isHttpFamily = family === AJ_DATA_SOURCE_FAMILY.HTTP;
  const hints = params.value
    .filter((row) => row.name?.trim())
    .map((row): SqlParamHint => {
      const kind =
        row.type?.trim().toLowerCase() === 'sql' ? 'fragment' : 'value';
      let usage: string | undefined;
      if (isHttpFamily) {
        usage = AJ_HTTP_PARAM_USAGE;
      } else if (!family) {
        usage = AJ_GENERIC_PARAM_USAGE[kind];
      }
      return {
        name: row.name.trim(),
        kind: isHttpFamily ? 'value' : kind,
        description: row.description || undefined,
        usage,
      };
    });
  return isJdbc.value ? [...hints, ...AJ_LOGIN_PARAM_HINTS] : hints;
});

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    labelWidth: 100,
  },
  wrapperClass: 'grid-cols-3',
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
  handleValuesChange(values) {
    currentSourceCode.value = values.sourceCode;
    currentCode.value = values.code;
  },
});

/** 查询内容的标题：MongoDB、Redis 是 JSON 查询配置 */
watch(queryExample, (example) => {
  formApi.updateSchema([
    { fieldName: 'query', label: example ? '查询配置' : '查询SQL' },
  ]);
});

/** 生成数据集编码：新增时可用，格式同复制数据集（前缀 + 时间戳） */
async function generateCode() {
  await formApi.setFieldValue('code', `dataset_${Date.now()}`);
  await formApi.validateField('code');
}

/** 填入 MongoDB、Redis 的查询配置示例 */
async function fillQueryExample() {
  if (queryExample.value) {
    await formApi.setFieldValue('query', queryExample.value);
  }
}

// ==================== HTTP 请求配置 ====================

/** 创建 HTTP 请求配置的初始值 */
function createHttpConfig(): HttpConfig {
  return {
    apiUrl: '',
    method: 'GET',
    header: AJ_DEFAULT_HTTP_HEADER,
    body: '',
  };
}

/** HTTP 请求字段转成可编辑的文本：AJ 的 header、body 可能存成 JSON 对象；null、缺失时用默认值 */
function toHttpText(value: unknown, defaultValue = ''): string {
  if (value === null || value === undefined) {
    return defaultValue;
  }
  return typeof value === 'string' ? value : JSON.stringify(value);
}

/** 请求方式：去空格、转大写；为空时用 GET */
function normalizeHttpMethod(value: unknown): string {
  return toHttpText(value).trim().toUpperCase() || 'GET';
}

/** 是否标准 JSON 对象的文本 */
function isJsonObjectText(text: string): boolean {
  try {
    const value = JSON.parse(text);
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  } catch {
    return false;
  }
}

/**
 * 解析 HTTP 数据集的 query，拆到各字段编辑。
 * 后端同 AJ 宽松解析（单引号、键不带引号等也合法），前端只认标准 JSON：解析不了或根不是对象时不拆字段，按原文编辑、保存。
 * 请求头字符串同理：不是标准 JSON 对象（如未加引号的参数占位符）时，也按原文编辑
 */
function parseHttpConfig(query?: string): HttpConfig {
  if (!query || !query.trim()) {
    return {
      ...createHttpConfig(),
      header: '',
    };
  }
  let config: unknown;
  try {
    config = JSON.parse(query);
  } catch {
    config = undefined;
  }
  if (config === null || typeof config !== 'object' || Array.isArray(config)) {
    ElMessage.warning('HTTP 请求配置不是标准 JSON 对象，按原文编辑');
    return {
      ...createHttpConfig(),
      raw: query,
    };
  }
  const { apiUrl, method, header, body } = config as Record<string, unknown>;
  if (
    typeof header === 'string' &&
    header.trim() &&
    !isJsonObjectText(header)
  ) {
    ElMessage.warning('HTTP 请求头不是标准 JSON 对象，按原文编辑');
    return {
      ...createHttpConfig(),
      raw: query,
    };
  }
  return {
    apiUrl: toHttpText(apiUrl),
    method: normalizeHttpMethod(method),
    header: toHttpText(header),
    body: toHttpText(body),
  };
}

/** HTTP 类型把请求字段合成 query 的 JSON 字符串；按原文编辑时原样提交，由后端按 AJ 宽松解析 */
function buildQuery(values: Record<string, any>): string {
  if (isSql.value) {
    return values.query ?? '';
  }
  if (values.httpRawMode) {
    return values.httpRaw ?? '';
  }
  return JSON.stringify({
    apiUrl: toHttpText(values.httpApiUrl).trim(),
    method: normalizeHttpMethod(values.httpMethod),
    header: toHttpText(values.httpHeader).trim(),
    body: toHttpText(values.httpBody),
  });
}

// ==================== 参数、转换 ====================

let rowKey = 0;

/** 详情回填：HTTP 类型的 query 是请求配置 JSON，拆到 http 字段编辑 */
function buildFormValues(data: AjDataSetRespVO) {
  const isHttp = data.type === AJ_DATA_SET_TYPE.HTTP;
  const http = isHttp ? parseHttpConfig(data.query) : createHttpConfig();
  params.value = (data.params ?? []).map((item) => ({
    ...item,
    validationScript: item.validationScript ?? '',
    required: item.required === true,
    nameLocked: AJ_PAGE_PARAM_NAMES.has(item.name),
  }));
  transforms.value = (data.transforms ?? []).map((item) => ({
    ...item,
    key: ++rowKey,
  }));
  return {
    id: data.id,
    version: data.version,
    type: data.type,
    code: data.code,
    name: data.name,
    description: data.description ?? '',
    sourceCode: data.sourceCode || undefined,
    cacheTime: data.cacheTime ?? 0,
    status: data.status,
    query: isHttp ? '' : (data.query ?? ''),
    httpRawMode: http.raw !== undefined,
    httpRaw: http.raw ?? '',
    httpMethod: http.method,
    httpApiUrl: http.apiUrl,
    httpHeader: http.header,
    httpBody: http.body,
  };
}

/** 提交时去掉前端字段（nameLocked）和回填带来的 sort：顺序以列表为准，保存时按提交顺序重新编号 */
function buildParams(): AjDataSetParam[] {
  return params.value.map(
    ({ nameLocked: _nameLocked, sort: _sort, ...row }) => ({
      ...row,
      name: row.name.trim(),
      validationScript: row.validationScript ?? '',
    }),
  );
}

/** 提交的数据转换：去掉前端的 key 和回填带来的 sort */
function buildTransforms(): AjDataSetTransform[] {
  return transforms.value.map(({ key: _key, sort: _sort, ...row }) => row);
}

/** 取数相关的请求字段：测试预览、保存共用；HTTP 类型不带数据源 */
function buildQueryReq(values: Record<string, any>) {
  return {
    sourceCode: isSql.value ? values.sourceCode : undefined,
    query: buildQuery(values),
    params: buildParams(),
    transforms: buildTransforms(),
  };
}

/** 测试预览的请求：其 JSON 即测试配置快照，保存前与当前配置比对 */
function buildTestReq(values: Record<string, any>) {
  return {
    id: values.id, // 修改时带上编号：没有脚本权限的人在脚本未改动时也能测试
    type: dataSetType.value,
    ...buildQueryReq(values),
  };
}

/** 提交前和测试前的校验：基本信息、参数、转换 */
async function validateAll(): Promise<boolean> {
  const { valid } = await formApi.validate();
  if (!valid) {
    return false;
  }
  const names = new Set<string>();
  for (const [index, row] of params.value.entries()) {
    const name = row.name.trim();
    if (!name) {
      activeTab.value = 'params';
      ElMessage.error(`第 ${index + 1} 个查询参数的参数名必填`);
      return false;
    }
    if (names.has(name)) {
      activeTab.value = 'params';
      ElMessage.error(`查询参数名重复：${name}`);
      return false;
    }
    names.add(name);
    if ((row.validationScript?.length ?? 0) > AJ_VALIDATION_SCRIPT_MAX_LENGTH) {
      activeTab.value = 'params';
      ElMessage.error(
        `参数 ${name} 的校验规则超过 ${AJ_VALIDATION_SCRIPT_MAX_LENGTH} 个字符`,
      );
      return false;
    }
  }
  for (const [index, row] of transforms.value.entries()) {
    if (!row.type || !row.transformScript || !row.transformScript.trim()) {
      activeTab.value = 'transform';
      ElMessage.error(`第 ${index + 1} 个数据转换还没有配置完整`);
      return false;
    }
    if (row.transformScript.length > AJ_TRANSFORM_SCRIPT_MAX_LENGTH) {
      activeTab.value = 'transform';
      ElMessage.error(
        `第 ${index + 1} 个数据转换的内容超过 ${AJ_TRANSFORM_SCRIPT_MAX_LENGTH} 个字符`,
      );
      return false;
    }
  }
  return true;
}

// ==================== 测试预览 ====================

const testing = ref(false);
const testResultText = ref('[]'); // 测试预览的结果（JSON 文本，可编辑，保存时取第一行作为结果样例）
const testResultError = ref(''); // 测试预览结果的 JSON 校验错误
const testColumns = ref<string[]>([]); // 测试预览的结果列名（JDBC 元数据），查询结果为空时用来生成只含字段名的结果样例

/** 当前配置是否就是测试通过的配置 */
async function isTestedConfig(): Promise<boolean> {
  const values = await formApi.getValues();
  return testedConfig.value === JSON.stringify(buildTestReq(values));
}

/** 测试预览：切到该页签时调用；上一次测试返回前不重复发起 */
async function runTest() {
  if (testing.value) {
    return;
  }
  testing.value = true;
  testedConfig.value = undefined;
  try {
    if (!(await validateAll())) {
      // 参数、转换校验失败时 validateAll 已切到对应页签；基本信息校验失败时离开测试页签
      if (activeTab.value === 'test') {
        activeTab.value = 'params';
      }
      return;
    }
    // 记下实际发出的配置：测试期间又修改了配置时，返回的结果不能作为当前配置的测试结果
    const req = buildTestReq(await formApi.getValues());
    const data = await testDataSet(req);
    testResultText.value = JSON.stringify(data.list ?? [], null, 2);
    testColumns.value = data.columns ?? [];
    testedConfig.value = JSON.stringify(req);
    if (!(await isTestedConfig())) {
      ElMessage.warning('测试预览期间配置已修改，请重新测试预览');
    }
  } catch {
    testResultText.value = '[]';
    testColumns.value = [];
  } finally {
    testing.value = false;
  }
}

/** 切到测试页签时执行测试 */
function handleTabChange(name: number | string) {
  if (name === 'test') {
    runTest();
  }
}

/**
 * 结果样例：只取预览结果的第一行（设计器和「数据预览」据此列出字段，后端也只保留一行）。
 * 第一行仍超过长度上限时，把过长的字符串值截短，字段名全部保留；字段太多时只保留字段名。
 * 预览结果为空、但关系型数据库返回了结果列名时，保存只含字段名（值为 null）的一行
 */
function buildSampleResult(result: unknown): string | undefined {
  if (
    Array.isArray(result) &&
    result.length === 0 &&
    testColumns.value.length > 0
  ) {
    return JSON.stringify([
      Object.fromEntries(testColumns.value.map((key) => [key, null])),
    ]);
  }
  const rows = Array.isArray(result) ? result.slice(0, 1) : result;
  const json = JSON.stringify(rows);
  if (
    json === undefined ||
    json.length <= AJ_SAMPLE_RESULT_MAX_LENGTH ||
    !Array.isArray(rows)
  ) {
    return json;
  }
  const shorten = (val: any) =>
    typeof val === 'string' && val.length > AJ_SAMPLE_RESULT_MAX_TEXT
      ? `${val.slice(0, AJ_SAMPLE_RESULT_MAX_TEXT)}…`
      : val;
  const shortened = rows.map((row: any) =>
    row && typeof row === 'object'
      ? Object.fromEntries(
          Object.entries(row).map(([key, val]) => [key, shorten(val)]),
        )
      : shorten(row),
  );
  const shortenedJson = JSON.stringify(shortened);
  if (shortenedJson.length <= AJ_SAMPLE_RESULT_MAX_LENGTH) {
    return shortenedJson;
  }
  // 字段太多：只保留字段名
  return JSON.stringify(
    shortened.map((row: any) =>
      row && typeof row === 'object'
        ? Object.fromEntries(Object.keys(row).map((key) => [key, null]))
        : null,
    ),
  );
}

// ==================== 弹窗 ====================

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (!(await validateAll())) {
      return;
    }
    modalApi.lock();
    try {
      if (testing.value) {
        ElMessage.warning('测试预览进行中，请稍候');
        return;
      }
      if (!(await isTestedConfig())) {
        ElMessage.error('请先测试预览，测试通过后才能保存');
        return;
      }
      let testResult: unknown;
      try {
        testResult = JSON.parse(testResultText.value);
      } catch (error) {
        activeTab.value = 'test';
        ElMessage.error(
          `测试预览的结果不是合法的 JSON：${error instanceof Error ? error.message : String(error)}`,
        );
        return;
      }
      const values = await formApi.getValues();
      const data: AjDataSetSaveReqVO = {
        id: values.id,
        version: values.version,
        code: values.code,
        name: String(values.name ?? '').trim(),
        description: values.description,
        type: dataSetType.value,
        status: values.status,
        cacheTime: values.cacheTime ?? 0,
        ...buildQueryReq(values),
        sampleResult: buildSampleResult(testResult),
      };
      await (isUpdate.value ? updateDataSet(data) : createDataSet(data));
      // 关闭并提示
      await modalApi.close();
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    // 新增时指定数据集类型（sql、http）；修改时按 id 取详情
    const data = modalApi.getData() as
      | undefined
      | { id?: number; type?: string };
    isUpdate.value = !!data?.id;
    dataSetType.value =
      data?.type === AJ_DATA_SET_TYPE.HTTP
        ? AJ_DATA_SET_TYPE.HTTP
        : AJ_DATA_SET_TYPE.SQL;
    params.value = [];
    transforms.value = [];
    activeTab.value = 'params';
    testedConfig.value = undefined;
    testResultText.value = '[]';
    testResultError.value = '';
    testColumns.value = [];
    modalApi.lock();
    try {
      dataSources.value = await getSimpleDataSourceList();
      await formApi.setState({
        schema: useFormSchema(
          toDataSourceOptions(dataSources.value),
          isUpdate.value,
        ),
      });
      if (data?.id) {
        const detail = await getDataSet(data.id);
        dataSetType.value = detail.type;
        await formApi.setValues(buildFormValues(detail));
      } else {
        await formApi.setValues({
          type: dataSetType.value,
          httpHeader: AJ_DEFAULT_HTTP_HEADER,
        });
      }
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4">
      <template #code="slotProps">
        <ElInput v-bind="slotProps.componentProps">
          <template v-if="!isUpdate" #append>
            <ElButton @click="generateCode">生成</ElButton>
          </template>
        </ElInput>
      </template>
      <template #query="slotProps">
        <div class="w-full">
          <ScriptEditor
            :model-value="slotProps.modelValue"
            :mode="
              queryExample ? AJ_MONACO_MODE.JAVASCRIPT : AJ_MONACO_MODE.SQL
            "
            :param-hints="sqlParamHints"
            height="220px"
            @update:model-value="
              slotProps.componentField['onUpdate:modelValue']($event)
            "
          />
          <div class="mt-1 text-xs leading-5 text-muted-foreground">
            {{ queryTip }}
            <ElButton
              v-if="queryExample"
              link
              type="primary"
              @click="fillQueryExample"
            >
              填入示例
            </ElButton>
          </div>
          <ParamHints :hints="sqlParamHints" />
          <!-- 动态 SQL 指令、MyBatis 动态标签：只有关系型数据库（JDBC）数据源支持 -->
          <template v-if="isJdbc">
            <div class="text-xs leading-5 text-muted-foreground">
              {{ AJ_DYNAMIC_SQL_TIP }}
              <ElPopover trigger="click" placement="top-start" :width="460">
                <template #reference>
                  <ElButton link type="primary">查看示例</ElButton>
                </template>
                <pre class="m-0 whitespace-pre text-xs">{{
                  AJ_DYNAMIC_SQL_EXAMPLE
                }}</pre>
              </ElPopover>
            </div>
            <div class="text-xs leading-5 text-muted-foreground">
              {{ AJ_MYBATIS_SQL_TIP }}
              <ElPopover trigger="click" placement="top-start" :width="560">
                <template #reference>
                  <ElButton link type="primary">查看 Pro 模板示例</ElButton>
                </template>
                <pre class="m-0 whitespace-pre text-xs">{{
                  AJ_MYBATIS_SQL_EXAMPLE
                }}</pre>
              </ElPopover>
            </div>
          </template>
        </div>
      </template>
    </Form>

    <ElTabs
      v-model="activeTab"
      type="card"
      class="mx-4"
      @tab-change="handleTabChange"
    >
      <!-- 查询参数 -->
      <ElTabPane name="params" label="查询参数">
        <ParamTable v-model="params" :set-code="currentCode" />
      </ElTabPane>
      <!-- 数据转换 -->
      <ElTabPane name="transform" label="数据转换">
        <TransformList v-model="transforms" />
      </ElTabPane>
      <!-- 测试预览 -->
      <ElTabPane name="test" label="测试预览" lazy>
        <div v-loading="testing">
          <ScriptEditor
            v-model="testResultText"
            :mode="AJ_MONACO_MODE.JSON"
            height="360px"
            @validate="
              testResultError = $event.valid ? '' : ($event.message ?? '')
            "
          />
          <div v-if="testResultError" class="mt-1 text-xs text-destructive">
            JSON 格式错误：{{ testResultError }}
          </div>
        </div>
      </ElTabPane>
    </ElTabs>
  </Modal>
</template>
