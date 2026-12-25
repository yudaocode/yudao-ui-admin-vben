<!-- Excel 报表查看器，也供匿名分享页复用 -->
<script lang="ts" setup>
import type { PropType } from 'vue';

import type {
  AjExcelParamConfig,
  AjExcelViewConfig,
  XlsxIoMode,
} from '@vben/plugins/ajreport/runtime';

import {
  computed,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { useRoute } from 'vue-router';

import { useAccess } from '@vben/access';
import { IconifyIcon } from '@vben/icons';
import {
  AJ_EXCEL_EXPORT_TYPE,
  AJ_EXCEL_PAGE_SIZES,
  AJ_EXCEL_PARAM_TYPE,
  AJ_PERMISSION,
  AJ_REPORT_TYPE,
  isAjShareSessionStale,
  isShareAccessRejected,
} from '@vben/plugins/ajreport';
import {
  canExportXlsxInBrowser,
  DOCX_MIME_TYPE,
  exportXlsxInBrowser,
  getPagingFallbackReason,
  getViewConfig,
  loadUniverSheetsIo,
  paginateSnapshot,
  parseSnapshot,
  resolvePagedSheetId,
  trimBlank,
  AjUniverSheet as UniverSheet,
  XLSX_IO_MODE,
} from '@vben/plugins/ajreport/runtime';
import { download } from '@vben/utils';

import {
  ElButton,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElMessage,
  ElNotification,
  ElPagination,
  ElResult,
  ElSwitch,
} from 'element-plus';

import {
  exportDocument,
  getDocumentDesign,
  previewDocument,
} from '#/api/report/ajreport/document';
import { shareAccessApi } from '#/api/report/ajreport/share/access';

import QueryParamField from './modules/query-param-field.vue';

/**
 * Excel 报表查看器（移植自 AJ-Report excelreport/viewer），也供匿名分享页复用：
 * 传入 shareToken 时使用通用的匿名预览和导出接口，并携带 Aj-Share-Token，
 * 且不带登录令牌、401 不跳登录页。
 * 预览：服务端按报表编码与查询参数展开数据集，返回可直接渲染的工作簿快照（公式格只带重算值），浏览器只读显示，不取数、不重算。
 * 导出 xlsx / pdf / docx、打印：服务端按最近一次预览的查询参数重新生成，不提交当前表格内容；打印用的 PDF 与导出 PDF 同一份。
 * 导出 xlsx 另可选浏览器处理（资源包开放时；后台、匿名分享相同）：选择后直接把这一版已完成的预览快照编码成 xlsx 下载，
 * 不重新取数、不请求后台（匿名不带登录令牌）：公式按预览带的展开后公式写回、预览值作缓存，AJ 图表转成 Excel 原生图表，
 * 有图表转不了时不下载、提示原因（菜单里写明），见 xlsx-io.ts、xlsx-native.ts。
 * 查询条件在表格上方紧凑排列（上游跟进 AF.23，原为左侧栏），控件见 query-param-field.vue；「重置」回到打开页面时的条件并重新查询。
 * 展示分页（上游跟进 AF.23）：查看设置开启后，底部分页条把一个工作表按行切页（见 sheet-pagination.ts），其他工作表不变；
 * 每次查询回到第 1 页；查看者可临时关掉分页看完整工作表。导出、打印仍是完整工作簿
 */
defineOptions({ name: 'ReportAjExcelViewer' });

const props = defineProps({
  // 内嵌查看时填满父容器，独立查看时使用整屏高度
  embedded: { type: Boolean, default: false },
  // 匿名分享访问令牌，传入时使用匿名接口
  shareToken: { type: String, default: '' },
  // 报表编码；不传时取路由参数 reportCode（分享场景由令牌决定报表，可不传）
  reportCode: { type: String, default: '' },
  // 导出文件名（不含扩展名）；分享场景没有报表编码时使用报表名称
  fileName: { type: String, default: '' },
  // 访问令牌被服务端拒绝（例如令牌已过期）时，换取新令牌的方法（参数为被拒请求所用的令牌）；换不到会抛错
  refreshToken: {
    type: Function as PropType<(usedToken?: string) => Promise<string>>,
    default: null,
  },
});

const XLSX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; // 浏览器处理导出 xlsx 的文件类型

const PAGE_SIZE_OPTIONS = AJ_EXCEL_PAGE_SIZES.toSorted((a, b) => a - b); // 分页条的每页行数选项，从小到大；源数组首项是默认值
const DEFAULT_PAGE_SIZE = AJ_EXCEL_PAGE_SIZES[0] ?? 50; // 展示分页的默认每页行数

/** 查询表单的一组：数据集编码及其参数；config 是设计器「查看设置」里该参数的显示设置 */
interface ParamGroup {
  name: string;
  children: { config?: AjExcelParamConfig; name: string; value: any }[];
}

type SetParam = Record<string, null | Record<string, any>>;

/** 预览、读模板返回的内容：管理端（DocumentDesign）与匿名（AjShareDocumentRespVO）都满足 */
interface DocumentContent {
  content?: string;
  reportType?: string;
  setParam?: string;
}

const route = useRoute();
const { hasAccessByCodes } = useAccess();

const frameRef = ref<InstanceType<typeof UniverSheet>>();
const paramGroups = ref<ParamGroup[]>([]); // 查询表单
const collapsed = ref(false); // 查询条件默认展开
const querying = ref(false); // 打开页面的首次加载（读模板、首次预览）、查询、重置进行中：期间不再发起查询、重置
const exporting = ref(false);
const xlsxExportCapable = ref(false); // 资源包开放浏览器 xlsx 导出（见 canExportXlsxInBrowser）
// 展示分页的状态：available 为查看设置开启了分页且有可分页的工作表；on 为查看者没有临时关掉分页；
// fallback 为分页的工作表不能分页的原因（生效的筛选、不能按页映射的条件格式），非空时回退到完整工作表并提示
const paging = reactive({
  available: false,
  on: true,
  fallback: '',
  page: 1,
  pageSize: DEFAULT_PAGE_SIZE,
  total: 0, // 表体行数（不含表头、隐藏行）
  sheetName: '',
});
// 最近一次预览的完整快照与查看设置：翻页、切换分页开关时由它重新切页，不再请求服务端
let currentSnapshot: null | Record<string, any> = null;
let currentViewConfig: AjExcelViewConfig | undefined;
// 上面这份快照所属的报表（见 viewIdentity）；换报表时清空，与当前不一致时重建只销毁旧表格，不再显示、翻页
let currentIdentity = '';
let pageSizeChosen = false; // 查看者在分页条改过每页行数后，重新查询时沿用，不再回到查看设置里的行数
// 表格重建串行执行：正在重建时又翻页，等这次完成后只按最新的页码再建一次；结果为最后一次重建是否成功
let rendering: null | Promise<boolean> = null;
let renderAgain = false;
// 当前快照的表格已完整挂载：重建（查询、翻页、换报表）进行中或最后一次重建失败时为 false
const sheetReady = ref(false);
// 打开页面时的查询参数（JSON 字符串），「重置」回到它：URL 初值合并后的模板参数，或首次预览实际使用的参数；
// 首次加载完成前为 null
let initialSetParamText: null | string = null;
let formViewConfig: AjExcelViewConfig | undefined; // 查询表单最近一次使用的查看设置：重置时按它重新渲染表单
// 查询表单对应的查询参数 { 数据集编码: { 参数名: 值 } }：预览成功时取服务端返回的，读模板时取模板保存的（或合并 URL 初值）；
// 保存的分组可能是 null
let setParamObject: SetParam = {};
// 导出、打印的依据：当前快照（currentSnapshot）所属的报表（见 viewIdentity）、取数实际使用的查询参数（服务端返回的，同 setParamObject 的形状）。
// 随快照一起记下，翻页重建失败后再翻页成功时仍按它导出；首次预览成功前、快照为空、换了报表后为空，
// 不用模板或空参数代替，避免导出与屏幕上的表格不一致。取数、解析失败时旧快照、旧表格还在，保持不变
const output = shallowRef<null | { identity: string; setParam: SetParam }>(
  null,
);
// 同一路由原地换了报表、而首次加载或查询还在进行：等它结束（结果按报表身份丢弃）后按新报表重新加载
let reloadPending = false;
// 当前报表的异步加载（读模板、预览）：换报表、离开页面时中止，在途的请求返回后见已中止即丢弃，随后换新的；
// 只比较报表身份不够，A→B→A 快速回跳后旧 A 的响应会被当成新的
let viewAbort = new AbortController();
// 点击“查询”时提交的查询参数（JSON 字符串），首次预览为空，由后端按保存的默认值取数
let setParamText = '';
let printFrame: HTMLIFrameElement | null = null; // 打印用的隐藏 iframe 及其 PDF 地址：下次打印或离开页面时移除、释放
let printUrl = '';
let unmounted = false; // 页面已离开：打印请求返回后不再创建 iframe 与 PDF 地址

const currentReportCode = computed(
  () =>
    props.reportCode || (route.query.reportCode as string | undefined) || '',
);
const canExport = computed(
  () => !!props.shareToken || !!currentReportCode.value,
); // 分享场景由令牌决定报表，没有 reportCode，也要显示导出按钮
// 当前查看的报表：管理端为报表编码；匿名分享的报表由分享页按分享编码决定，同一查看器内不变，
// 访问令牌续期（换新令牌）不算换报表，不清导出依据
const viewIdentity = computed(() =>
  props.shareToken ? 'share' : `report:${currentReportCode.value}`,
);
// 导出、打印：首次加载、查询、重置进行中，表格重建中或没有完整挂载，或没有当前报表的预览结果时不可用（同 Word、PDF 查看器）
const outputReady = computed(
  () =>
    !querying.value &&
    sheetReady.value &&
    output.value?.identity === viewIdentity.value,
);
const hasViewPermission = computed(
  () =>
    !!props.shareToken ||
    hasAccessByCodes([
      AJ_PERMISSION.DOCUMENT.query,
      AJ_PERMISSION.DOCUMENT.design,
    ]),
);
const hasParams = computed(() =>
  paramGroups.value.some((group) => group.children.length > 0),
); // 有查询参数时才显示查询条件区及其开关
const showGroupName = computed(
  () =>
    paramGroups.value.filter((group) => group.children.length > 0).length > 1,
); // 不止一个数据集有参数时，在每组前标出数据集编码，区分同名参数

/**
 * 管理端接口的错误已由全局拦截器提示；匿名接口与本地错误需要页面自己提示。
 * 已离开页面、分享会话已中断时不再提示
 */
function shouldNotify(error: unknown) {
  return (
    !unmounted &&
    !isAjShareSessionStale(error) &&
    error instanceof Error &&
    (!!props.shareToken || !(error as { isAxiosError?: boolean }).isAxiosError)
  );
}

/**
 * 匿名请求：被服务端拒绝（isShareAccessRejected：令牌过期、分享撤销）时先换一次新令牌再重试一次；
 * 换不到则由分享页切到失效状态。已离开页面时不再换令牌、不再重试
 */
async function withShareToken<T>(
  request: (token: string) => Promise<T>,
): Promise<T> {
  const usedToken = props.shareToken;
  try {
    return await request(usedToken);
  } catch (error) {
    if (unmounted || !props.refreshToken || !isShareAccessRejected(error)) {
      throw error;
    }
    const token = await props.refreshToken(usedToken);
    if (unmounted) {
      throw error;
    }
    return await request(token);
  }
}

/** 展开、收起查询条件；表格随容器大小自动调整 */
function toggleQueryBar() {
  collapsed.value = !collapsed.value;
}

/** 控件宽度：日期时间、多选下拉放宽，其余统一宽度，保持一行能放下多个条件 */
function fieldWidthClass(config?: AjExcelParamConfig) {
  if (config?.type === AJ_EXCEL_PARAM_TYPE.DATETIME) {
    return '!w-[200px]';
  }
  if (config?.type === AJ_EXCEL_PARAM_TYPE.SELECT && config.multiple) {
    return '!w-[220px]';
  }
  return '!w-[160px]';
}

/** 解析 JSON 对象文本；不是对象或解析失败时返回 fallback */
function parseJson<T>(text: string | undefined, fallback: T): T {
  try {
    const value = text ? JSON.parse(text) : null;
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
}

/** 查询：按表单里的参数重新预览，分页回到第 1 页（见 preview） */
async function searchPreview() {
  if (querying.value) {
    return;
  }
  setParamText = JSON.stringify(buildFormSetParam());
  // 说明：本轮有意保持与 AJ 一致，查询时销毁并重建表格（见 createSheet），不改成局部刷新
  querying.value = true;
  try {
    await preview();
  } finally {
    endQuery();
  }
}

/**
 * 重置：表单回到打开页面时的查询参数（含 URL 初值）并重新查询。
 * 重查取数失败时不改导出依据 output：导出、打印仍按画面上这份快照的参数，与表格一致
 */
async function resetQuery() {
  if (querying.value || initialSetParamText === null) {
    return;
  }
  renderForm(formViewConfig, parseJson(initialSetParamText, {}));
  setParamText = initialSetParamText;
  querying.value = true;
  try {
    await preview();
  } finally {
    endQuery();
  }
}

/** 首次加载、查询、重置结束：放开查询；期间同路由换了报表的，按新报表重新加载 */
function endQuery() {
  querying.value = false;
  if (reloadPending) {
    reloadPending = false;
    void loadInitial();
  }
}

/**
 * 表单值转成提交的参数值：多选用英文逗号拼接（与 SQL 的 in (${参数}) 配合）；undefined（清空的下拉）提交空串，保留参数键
 * （JSON 会丢掉 undefined 的键，回显后查询项消失）；null（模板已有的 NULL、清空的日期）原样提交，JSON 保留键，仍绑定 SQL NULL；其他原样
 */
function toParamValue(value: any) {
  if (Array.isArray(value)) {
    return value.join(',');
  }
  return value === undefined ? '' : value;
}

/** 表单里的参数转成提交的查询参数 { 数据集编码: { 参数名: 值 } } */
function buildFormSetParam() {
  return Object.fromEntries(
    paramGroups.value
      .filter((group) => group.name)
      .map((group) => [
        group.name,
        Object.fromEntries(
          group.children.map((param) => [
            param.name,
            toParamValue(param.value),
          ]),
        ),
      ]),
  );
}

/** 参数值转成表单值：显示为多选下拉时拆成数组；显示为下拉时转成字符串，与选项的值一致 */
function toFormValue(value: any, config?: AjExcelParamConfig) {
  if (
    config?.type !== AJ_EXCEL_PARAM_TYPE.SELECT ||
    !config.options ||
    value === null ||
    value === undefined
  ) {
    return value;
  }
  if (!config.multiple) {
    return String(value);
  }
  return String(value) === '' ? [] : String(value).split(',');
}

/** URL 查询参数里可能是报表参数的键：管理端的 reportCode 是报表编码，不当作参数 */
function isUrlParamKey(key: string) {
  return !!props.shareToken || key !== 'reportCode';
}

/**
 * URL 中的查询参数初值（上游跟进 UP-F02）：只取持久模板 setParam 已声明的参数，键为「数据集编码.参数名」或「参数名」（前者优先，
 * 后者对所有声明了该参数的数据集生效），同一个键出现多次时用英文逗号拼接，不丢值；未声明的键忽略，不进入取数。
 * 匿名分享时后端仍按数据集声明的参数过滤（AjDataSetServiceImpl#filterShareContext）
 *
 * @return 合并了 URL 初值的查询参数；URL 没有命中声明的参数时返回 null
 */
function buildUrlSetParam(): null | SetParam {
  const urlValue = (key: string) => {
    if (!isUrlParamKey(key)) {
      return undefined;
    }
    const value = route.query[key];
    if (value === null || value === undefined) {
      return undefined;
    }
    return Array.isArray(value)
      ? value.filter((item) => item !== null && item !== undefined).join(',')
      : value;
  };
  let hit = false;
  const setParam: SetParam = Object.fromEntries(
    Object.entries(setParamObject).map(([setCode, params]) => {
      if (!params) {
        return [setCode, params];
      }
      const merged = { ...params };
      for (const paramName of Object.keys(params)) {
        const value =
          urlValue(`${setCode}.${paramName}`) ?? urlValue(paramName);
        if (value === undefined) {
          continue;
        }
        merged[paramName] = value;
        hit = true;
      }
      return [setCode, merged];
    }),
  );
  return hit ? setParam : null;
}

/**
 * 按查询参数与查看设置渲染查询表单：分组为 null 时同 AJ 的 for...in，当作没有参数的空分组
 *
 * @param viewConfig 查看设置
 * @param source 表单的取值，默认为 setParamObject；重置时传入打开页面时的参数
 */
function renderForm(
  viewConfig?: AjExcelViewConfig,
  source: SetParam = setParamObject,
) {
  formViewConfig = viewConfig;
  paramGroups.value = Object.entries(source).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => {
      const config = viewConfig?.params?.[name]?.[paramName];
      return {
        name: paramName,
        value: toFormValue(value, config),
        config,
      };
    }),
  }));
}

/** 解析报表内容里的查看设置；内容为空或不是快照时没有设置 */
function parseViewConfig(content?: string) {
  try {
    return getViewConfig(parseSnapshot(content));
  } catch {
    return undefined;
  }
}

/**
 * 读取持久模板（查询参数的声明与默认值、查看设置），渲染查询表单：管理端用 get（查询或设计权限都可访问），匿名用分享令牌的详情。
 * 预览失败时（如模板默认值不可查询）用户仍可在表单里改参数重新查询
 *
 * @param mergeUrl 是否按已声明的参数合并 URL 初值，作为首次正式预览的查询参数
 * @return 是否读到了模板
 */
async function loadTemplate(mergeUrl: boolean) {
  const signal = viewAbort.signal;
  let detail: DocumentContent | null;
  try {
    detail = props.shareToken
      ? await withShareToken((token) => shareAccessApi.getShareDocument(token))
      : await getDocumentDesign(currentReportCode.value);
  } catch {
    // 管理端接口错误宿主已提示；读不到模板时照常按保存的默认值预览
    return false;
  }
  // 读取期间同路由换了报表：旧模板丢弃；不是 Excel 报表的内容不能当工作簿读
  if (!detail || detail.reportType !== AJ_REPORT_TYPE.EXCEL || signal.aborted) {
    return false;
  }
  setParamObject = parseJson(detail.setParam, {});
  const urlSetParam = mergeUrl ? buildUrlSetParam() : null;
  if (urlSetParam) {
    setParamObject = urlSetParam;
    setParamText = JSON.stringify(urlSetParam);
  }
  renderForm(parseViewConfig(detail.content));
  return true;
}

/**
 * 打开页面：URL 带了查询参数时，先读持久模板，按已声明的参数合并 URL 初值后再做首次正式预览（模板默认值不可查询时也能用 URL 的值）；
 * 首次预览失败且还没有表单时，读模板渲染表单，供修改参数后重查
 */
async function loadInitial() {
  // 整段占用 querying：读模板到首次预览（及失败后读模板）完成前，不响应查询、重置，避免与首次预览交错
  const signal = viewAbort.signal;
  querying.value = true;
  try {
    const templateLoaded =
      Object.keys(route.query).some((key) => isUrlParamKey(key)) &&
      (await loadTemplate(true));
    // 期间同路由换了报表：不再继续，结束后按新报表重新加载（见 endQuery）
    if (signal.aborted) {
      return;
    }
    // 「重置」的基线：URL 命中声明的参数时为合并后的参数（首次预览就按它取数）；否则为首次预览返回的参数
    if (templateLoaded && setParamText) {
      initialSetParamText = setParamText;
    }
    // 首次预览失败且还没有表单时，读模板渲染表单，基线为模板里的参数
    if (!(await preview()) && !templateLoaded && !signal.aborted) {
      await loadTemplate(false);
    }
    if (signal.aborted) {
      return;
    }
    if (initialSetParamText === null) {
      initialSetParamText = JSON.stringify(setParamObject);
    }
  } finally {
    endQuery();
  }
}

/**
 * 预览：取数后渲染查询表单和表格；调用方用 querying 保证同一时间只有一次预览
 *
 * @return 是否预览成功（当前报表的快照渲染成功）；取数、解析失败时不改表单、表格、导出参数
 */
async function preview(): Promise<boolean> {
  // 发起时的报表：同路由换了报表（含换走再换回）后返回的旧响应丢弃，不渲染、不改表单与导出参数
  const identity = viewIdentity.value;
  const signal = viewAbort.signal;
  // 分享场景请求体只带查询参数；报表由令牌决定。渲染只用公开字段，管理端、匿名的预览结果都满足
  let data: DocumentContent | null;
  try {
    data = props.shareToken
      ? await withShareToken((token) =>
          shareAccessApi.previewShareDocument(token, {
            setParam: setParamText,
          }),
        )
      : await previewDocument({
          reportCode: currentReportCode.value,
          setParam: setParamText,
        });
  } catch (error) {
    // 管理端接口错误宿主已提示；匿名接口的错误在这里提示
    if (props.shareToken && shouldNotify(error)) {
      ElMessage.error((error as Error).message);
    }
    return false;
  }
  if (!data || signal.aborted) {
    return false;
  }
  // 接口按库里报表的类型返回内容：不是 Excel 报表的快照不能交给表格渲染
  if (data.reportType !== AJ_REPORT_TYPE.EXCEL) {
    ElMessage.error('报表不存在或不是 Excel 报表');
    return false;
  }
  let snapshot: null | Record<string, any>;
  let nextSetParam: SetParam;
  try {
    snapshot = parseSnapshot(data.content);
    nextSetParam = data.setParam ? JSON.parse(data.setParam) : {};
  } catch {
    ElMessage.error('报表内容格式不正确，无法显示');
    return false;
  }
  // 解析都成功后，表单按这次实际使用的参数渲染（保留原值）
  setParamObject = nextSetParam;
  const viewConfig = getViewConfig(snapshot);
  renderForm(viewConfig);
  // 展示分页：每次查询回到第 1 页；每页行数用查看设置的，查看者改过时沿用
  currentSnapshot = snapshot;
  currentViewConfig = viewConfig;
  currentIdentity = identity;
  // 导出、打印的依据随快照更新；空快照（没有内容）不放开
  output.value = snapshot ? { identity, setParam: nextSetParam } : null;
  paging.page = 1;
  if (!pageSizeChosen) {
    paging.pageSize = viewConfig?.pagination?.pageSize || DEFAULT_PAGE_SIZE;
  }
  // 以最后一次重建为准：当前报表的快照挂载成功才算预览成功（导出、打印同时可用，见 outputReady）
  const rendered = await requestRender();
  return rendered && !!snapshot && !signal.aborted;
}

/** 分页条改了每页行数：回到第 1 页，之后的查询沿用这个行数 */
function handlePageSizeChange(size: number) {
  paging.pageSize = size;
  pageSizeChosen = true;
  paging.page = 1;
  void requestRender();
}

/** 分页条翻页（每页行数变化由 handlePageSizeChange 处理，这里忽略） */
function handlePageChange(page: number, size: number) {
  if (size !== paging.pageSize || page === paging.page) {
    return;
  }
  paging.page = page;
  void requestRender();
}

/** 分页开关切换：按新的开关重建表格 */
function handlePagingSwitch() {
  void requestRender();
}

/** 读取「还要再建」标记（经函数读取，避免循环条件被当成常量） */
function shouldRenderAgain() {
  return renderAgain;
}

/**
 * 重建表格，串行执行：上一次还在重建时只记下「还要再建」，完成后按最新的页码、开关再建一次，
 * 连续翻页不会同时挂载多个工作簿
 */
async function requestRender(): Promise<boolean> {
  if (rendering) {
    renderAgain = true;
    return rendering;
  }
  sheetReady.value = false;
  rendering = (async () => {
    let created: boolean;
    do {
      renderAgain = false;
      created = await renderPage();
    } while (shouldRenderAgain());
    sheetReady.value = created;
    return created;
  })();
  try {
    return await rendering;
  } finally {
    rendering = null;
  }
}

/**
 * 按当前页码切出分页的工作表后建表格：查看设置没有开启分页、没有可分页的工作表（如都已隐藏）或查看者关掉了分页时，
 * 显示完整的快照；页码超出范围时收回到首页或末页。
 * 分页的工作表不能分页时（生效的筛选、不能按页映射的条件格式，见 getPagingFallbackReason）也显示完整的快照，分页条只给提示
 */
async function renderPage() {
  // 换了报表、新报表还没有预览成功：销毁上一报表的表格，收起分页条
  if (currentIdentity !== viewIdentity.value) {
    paging.available = false;
    paging.fallback = '';
    await frameRef.value?.destroy();
    return false;
  }
  let data = currentSnapshot;
  const pagination = currentViewConfig?.pagination;
  const sheetId =
    data && pagination?.enabled ? resolvePagedSheetId(data, pagination) : null;
  paging.available = !!sheetId;
  paging.fallback =
    (data && sheetId && getPagingFallbackReason(data, sheetId)) || '';
  if (paging.fallback && data && sheetId) {
    paging.sheetName = data.sheets[sheetId]?.name || sheetId;
  }
  if (data && pagination && paging.available && paging.on && !paging.fallback) {
    const result = paginateSnapshot(
      data,
      pagination,
      paging.page,
      paging.pageSize,
    );
    if (result) {
      data = result.snapshot;
      paging.page = result.page;
      paging.total = result.total;
      paging.sheetName = result.sheetName;
    }
  }
  return await createSheet(data, currentViewConfig);
}

/** 按最近一次成功预览的查询参数生成导出文件：服务端按保存的模板和查询参数生成，不提交当前表格的数据 */
async function fetchExportFile(exportType: string): Promise<Blob> {
  // 按钮在 outputReady 之前已禁用；这里再拦一次，不用空参数或模板参数导出
  const current = output.value;
  if (!outputReady.value || !current) {
    throw new Error('还没有预览结果，请先查询');
  }
  const data = { setParam: JSON.stringify(current.setParam), exportType };
  return props.shareToken
    ? await withShareToken((token) =>
        shareAccessApi.exportShareDocument(token, data),
      )
    : await exportDocument({ reportCode: currentReportCode.value, ...data });
}

/**
 * 浏览器处理导出 xlsx：只把屏幕上这一版预览的完整快照（后台或匿名预览接口按同一权限取好数，不是分页、收起空白后的显示用快照）编码成 xlsx，
 * 不重新取数、不请求服务端。加载编解码、编码期间离开页面时不下载（返回 null）；重新查询、换了报表时不导出，避免与屏幕上的表格不一致。
 * warnings 是编码器报告的没有保留或已降级的内容，文件照常下载
 */
async function encodeBrowserXlsx(): Promise<null | {
  blob: Blob;
  warnings: string[];
}> {
  const snapshot = currentSnapshot;
  const identity = output.value?.identity;
  if (!outputReady.value || !snapshot) {
    throw new Error('还没有预览结果，请先查询');
  }
  const assertCurrent = () => {
    if (
      !outputReady.value ||
      currentSnapshot !== snapshot ||
      output.value?.identity !== identity
    ) {
      throw new Error('预览已经更新，请重新导出');
    }
  };
  const io = await loadUniverSheetsIo('sheets', 'encodeXlsxWithReport');
  if (unmounted) {
    return null;
  }
  assertCurrent();
  const { bytes, warnings } = await exportXlsxInBrowser(snapshot, io);
  if (unmounted) {
    return null;
  }
  assertCurrent();
  return {
    blob: new Blob([bytes], { type: XLSX_MIME_TYPE }),
    warnings,
  };
}

/**
 * 导出 Excel、PDF 或 Word：默认服务端按最近一次成功预览的查询参数重新生成；xlsx 可选浏览器处理（见 encodeBrowserXlsx）。
 * 失败时明确提示，不自动换另一种方式
 */
async function handleExport(
  exportType: string,
  mode: XlsxIoMode = XLSX_IO_MODE.SERVER,
) {
  const isPdf = exportType === AJ_EXCEL_EXPORT_TYPE.PDF;
  const isWord = exportType === AJ_EXCEL_EXPORT_TYPE.WORD;
  const browser =
    mode === XLSX_IO_MODE.BROWSER && exportType === AJ_EXCEL_EXPORT_TYPE.EXCEL;
  let ext = '.xlsx';
  let mimeType = XLSX_MIME_TYPE;
  if (isPdf) {
    ext = '.pdf';
    mimeType = 'application/pdf';
  } else if (isWord) {
    // docx 用自己的类型（不是 .doc 的 application/msword）
    ext = '.docx';
    mimeType = DOCX_MIME_TYPE;
  }
  const fileName =
    (currentReportCode.value || props.fileName || 'report') + ext;
  // 上一次导出、打印还没结束时不重复发起
  if (exporting.value) {
    return;
  }
  exporting.value = true;
  try {
    const result = browser
      ? await encodeBrowserXlsx()
      : { blob: await fetchExportFile(exportType), warnings: [] as string[] };
    if (result) {
      download.file(result.blob, fileName, mimeType);
      if (result.warnings.length > 0) {
        ElNotification.warning({
          message: `文件已导出，但以下内容可能没有保留：${result.warnings.join('；')}`,
        });
      }
    }
  } catch (error: any) {
    // 管理端接口错误宿主已提示；匿名接口与本地错误在这里提示
    if (shouldNotify(error)) {
      ElMessage.error(
        browser
          ? `导出失败：${error.message}；可以改用服务端处理再试`
          : error.message,
      );
    }
  } finally {
    exporting.value = false;
  }
}

/** 导出 xlsx 的下拉菜单：服务端处理、浏览器处理 */
function handleExportMenu(command: number | string) {
  void handleExport(
    AJ_EXCEL_EXPORT_TYPE.EXCEL,
    String(command) === XLSX_IO_MODE.BROWSER
      ? XLSX_IO_MODE.BROWSER
      : XLSX_IO_MODE.SERVER,
  );
}

/** 移除打印用的 iframe，释放 PDF 地址 */
function removePrintFrame() {
  printFrame?.remove();
  printFrame = null;
  if (printUrl) {
    URL.revokeObjectURL(printUrl);
  }
  printUrl = '';
}

/**
 * 打印（上游跟进 UP-F03）：生成与导出 PDF 相同的文件（A4，纸张方向按查看设置，超出一页时分页），载入隐藏 iframe 后
 * 打开浏览器的打印预览；浏览器不允许在 iframe 里打印 PDF 时，改为新窗口打开，由用户在 PDF 查看器里打印
 */
async function handlePrint() {
  exporting.value = true;
  try {
    const blob = await fetchExportFile(AJ_EXCEL_EXPORT_TYPE.PDF);
    // 生成 PDF 期间已离开页面：不再创建 iframe 与 PDF 地址
    if (unmounted) {
      return;
    }
    removePrintFrame();
    printUrl = URL.createObjectURL(
      new Blob([blob], { type: 'application/pdf' }),
    );
    const frame = document.createElement('iframe');
    frame.style.cssText =
      'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    const url = printUrl;
    frame.addEventListener('load', () => {
      try {
        frame.contentWindow!.focus();
        frame.contentWindow!.print();
      } catch {
        // 未传 noopener，返回 null 即新窗口被浏览器拦截
        if (!window.open(url, '_blank')) {
          ElMessage.warning('浏览器阻止了新窗口，请允许弹出窗口后重试');
        }
      }
    });
    frame.src = printUrl;
    document.body.append(frame);
    printFrame = frame;
  } catch (error: any) {
    // 管理端接口错误宿主已提示；匿名接口与本地错误在这里提示
    if (shouldNotify(error)) {
      ElMessage.error(error.message);
    }
  } finally {
    exporting.value = false;
  }
}

/**
 * 初始化表格（只读：不显示工具栏、公式栏，不可编辑；公式格显示服务端算好的值，浏览器里不重算）
 *
 * 查看设置（上游跟进 UP-F04）：hideHeaders 隐藏行号列标；hideBlank 把每个工作表收到有内容的行列（含只有样式的空白单元格、
 * 合并、图片、图表），只影响查看，导出仍是完整工作簿；都没有设置时同旧报表。
 * 图表按后端展开后的数据画、只读（上游 IB74GZ），见 univer-sheet.vue
 *
 * @return 是否创建成功；失败时旧表格已销毁，导出、打印不可用（见 sheetReady），同一查询的参数保留，之后挂载成功即恢复
 */
async function createSheet(
  snapshot: null | Record<string, any>,
  viewConfig?: AjExcelViewConfig,
): Promise<boolean> {
  const data =
    snapshot && viewConfig?.hideBlank ? trimBlank(snapshot) : snapshot;
  const frame = frameRef.value;
  if (unmounted || !frame) {
    return false;
  }
  try {
    // 重新查询时先销毁旧表格再创建（create 内部处理）
    await frame.create(data, {
      mode: 'view',
      hideHeaders: !!viewConfig?.hideHeaders,
    });
    if (unmounted) {
      return false;
    }
    // 表格挂载成功后再查浏览器 xlsx 导出能力：复用表格已加载的 sheets 入口，资源包首次加载失败、之后恢复时随之刷新
    const capable = await canExportXlsxInBrowser();
    if (!unmounted) {
      xlsxExportCapable.value = capable;
    }
    return !unmounted;
  } catch (error) {
    // 加载失败（如资源包下载失败）时 UniverSheet 已在组件内给出提示；屏幕上没有表格，导出、打印不可用（见 sheetReady）
    console.error(error);
    return false;
  }
}

/**
 * 同一路由原地切换报表（只改 reportCode）：清掉上一报表的导出依据、查询条件、表格与分页，按新报表重新加载；
 * 正在加载、查询时等它结束（旧响应按报表身份丢弃）再加载。表格经串行重建销毁（见 renderPage），
 * 上一报表的表格还在创建时，等它创建完再销毁。匿名分享的身份不随访问令牌续期变化，不会触发
 */
watch(viewIdentity, () => {
  viewAbort.abort();
  viewAbort = new AbortController();
  output.value = null;
  currentSnapshot = null;
  currentViewConfig = undefined;
  // 快照不再属于任何报表：换回原报表时也不会按空快照建表格，等新的预览成功
  currentIdentity = '';
  void requestRender();
  initialSetParamText = null;
  setParamText = '';
  setParamObject = {};
  formViewConfig = undefined;
  paramGroups.value = [];
  if (!hasViewPermission.value) {
    return;
  }
  if (querying.value) {
    reloadPending = true;
  } else {
    void loadInitial();
  }
});

/** 初始化 */
onMounted(() => {
  if (hasViewPermission.value) {
    void loadInitial();
  }
});

/** 卸载 */
onBeforeUnmount(() => {
  unmounted = true;
  viewAbort.abort();
  removePrintFrame();
});
</script>

<template>
  <div
    class="bg-background flex w-full flex-col overflow-hidden"
    :class="embedded ? 'h-full' : 'h-screen'"
  >
    <ElResult
      v-if="!hasViewPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有查看该 Excel 报表的权限（${AJ_PERMISSION.DOCUMENT.query}），请联系管理员`"
    />
    <template v-else>
      <!-- 窄屏放不下时工具栏横向滚动，按钮不被截断 -->
      <div
        class="border-border flex h-9 flex-none items-center overflow-x-auto overflow-y-hidden border-b px-3"
      >
        <!-- 查询条件的展开、收起：收起后表格占满高度 -->
        <ElButton
          v-if="hasParams"
          class="mr-4"
          type="primary"
          link
          size="small"
          @click="toggleQueryBar"
        >
          <IconifyIcon
            :icon="collapsed ? 'ep:arrow-down' : 'ep:arrow-up'"
            class="mr-1 inline-block"
          />
          查询条件
        </ElButton>
        <!-- 导出 xlsx：浏览器处理只在资源包开放时出现（后台、匿名分享相同）；默认服务端 -->
        <ElDropdown
          v-if="canExport && xlsxExportCapable"
          trigger="click"
          :disabled="exporting || !outputReady"
          @command="handleExportMenu"
        >
          <ElButton
            class="mr-4"
            type="primary"
            link
            size="small"
            :loading="exporting"
            :disabled="!outputReady"
          >
            <IconifyIcon icon="ep:download" class="mr-1 inline-block" />
            导出excel
            <IconifyIcon icon="ep:arrow-down" class="ml-0.5 inline-block" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem :command="XLSX_IO_MODE.SERVER">
                服务端处理（默认）：按当前查询条件重新取数生成
              </ElDropdownItem>
              <ElDropdownItem :command="XLSX_IO_MODE.BROWSER">
                浏览器处理：直接导出当前预览，保留公式，常见图表转为 Excel
                原生图表
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <ElButton
          v-else-if="canExport"
          class="mr-4"
          type="primary"
          link
          size="small"
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.EXCEL)"
        >
          <IconifyIcon icon="ep:download" class="mr-1 inline-block" />
          导出excel
        </ElButton>
        <ElButton
          v-if="canExport"
          class="mr-4"
          type="primary"
          link
          size="small"
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.PDF)"
        >
          <IconifyIcon icon="ep:document" class="mr-1 inline-block" />
          导出pdf
        </ElButton>
        <!-- 导出 Word：服务端把第一个工作表写成可编辑的 docx 表格，取数、权限同导出 Excel、PDF -->
        <ElButton
          v-if="canExport"
          class="mr-4"
          type="primary"
          link
          size="small"
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(AJ_EXCEL_EXPORT_TYPE.WORD)"
        >
          <IconifyIcon icon="ep:tickets" class="mr-1 inline-block" />
          导出word
        </ElButton>
        <!-- 打印：按查看设置的 A4 纸张方向生成 PDF（与导出 PDF 同一份），在浏览器打印预览里打印（上游跟进 UP-F03） -->
        <ElButton
          v-if="canExport"
          class="mr-4"
          type="primary"
          link
          size="small"
          :loading="exporting"
          :disabled="!outputReady"
          @click="handlePrint"
        >
          <IconifyIcon icon="ep:printer" class="mr-1 inline-block" />
          打印
        </ElButton>
      </div>
      <!-- 查询条件：表格上方紧凑排列，放不下时换行；多个数据集都有参数时在每组前标出数据集编码 -->
      <div
        v-if="hasParams && !collapsed"
        class="border-border flex flex-none flex-wrap items-center gap-x-4 gap-y-2 border-b px-3 py-2 text-xs"
      >
        <template
          v-for="(group, groupIndex) in paramGroups"
          :key="`${groupIndex}excel`"
        >
          <span
            v-if="showGroupName && group.children.length > 0"
            class="bg-muted text-muted-foreground rounded-sm px-1.5 leading-5"
          >
            {{ group.name }}
          </span>
          <div
            v-for="(param, paramIndex) in group.children"
            :key="`${paramIndex}excel2`"
            class="flex items-center"
          >
            <!-- 按查看设置显示中文标签与控件（上游跟进 UP-F01）；没有设置时同旧报表：参数名 + 文本框 -->
            <label
              class="text-muted-foreground mr-1.5 whitespace-nowrap"
              :title="`${group.name}.${param.name}`"
            >
              {{ param.config?.label || param.name }}：
            </label>
            <QueryParamField
              v-model="param.value"
              :config="param.config"
              size="small"
              :width-class="fieldWidthClass(param.config)"
            />
          </div>
        </template>
        <div class="flex items-center gap-2">
          <ElButton
            type="primary"
            size="small"
            :loading="querying"
            @click="searchPreview"
          >
            查询
          </ElButton>
          <ElButton size="small" :disabled="querying" @click="resetQuery">
            重置
          </ElButton>
        </div>
      </div>
      <div class="relative min-h-0 flex-auto">
        <UniverSheet ref="frameRef" />
      </div>
      <!-- 展示分页：查看设置开启且有可分页的工作表时显示；关掉开关看完整工作表，查询后回到第 1 页 -->
      <div
        v-if="paging.available"
        class="border-border text-muted-foreground flex flex-none flex-wrap items-center gap-x-3 gap-y-1 border-t px-3 py-1 text-xs"
      >
        <!-- 分页的工作表不能分页（生效的筛选、不能按页映射的条件格式）时，显示完整工作表，只提示原因 -->
        <span v-if="paging.fallback" class="text-warning">
          工作表「{{ paging.sheetName }}」{{
            paging.fallback
          }}，已显示完整工作表
        </span>
        <span v-else class="flex items-center gap-1.5">
          <ElSwitch
            v-model="paging.on"
            size="small"
            @change="handlePagingSwitch"
          />
          分页显示
        </span>
        <template v-if="!paging.fallback && paging.on">
          <span class="max-w-60 truncate" :title="paging.sheetName">
            工作表「{{ paging.sheetName }}」
          </span>
          <ElPagination
            :current-page="paging.page"
            :page-size="paging.pageSize"
            :page-sizes="PAGE_SIZE_OPTIONS"
            :total="paging.total"
            layout="total, sizes, prev, pager, next, jumper"
            size="small"
            background
            @current-change="
              (page: number) => handlePageChange(page, paging.pageSize)
            "
            @size-change="handlePageSizeChange"
          />
        </template>
        <span v-else-if="!paging.fallback">当前显示完整工作表</span>
      </div>
    </template>
  </div>
</template>
