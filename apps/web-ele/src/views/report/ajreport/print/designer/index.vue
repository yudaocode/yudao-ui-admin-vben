<!-- 打印模板设计器 -->
<script lang="ts" setup>
import type {
  DesignElementType,
  DesignSelection,
  PrintSampleData,
} from '@vben/plugins/ajreport/runtime';

import type {
  AjDataSetCodeRespVO,
  AjDataSetRespVO,
} from '#/api/report/ajreport/data-set';
import type { AjPrintRespVO } from '#/api/report/ajreport/print';

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { confirm } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import {
  AJ_PERMISSION,
  AJ_REPORT_TYPE,
  getReportPagePath,
  validatePrintContent,
} from '@vben/plugins/ajreport';
import {
  collectPrintDataSetFields,
  collectPrintSampleFields,
  DESIGN_ELEMENT_TYPES,
  downloadPrintFile,
  getConfiguredHiprintRuntime,
  parsePrintFile,
  parsePrintSample,
  PRINT_DATA_SET_ROWS_FIELD,
  PrintDesigner,
} from '@vben/plugins/ajreport/runtime';
import { openWindow, parseId } from '@vben/utils';

import {
  ElAlert,
  ElButton,
  ElButtonGroup,
  ElCollapse,
  ElCollapseItem,
  ElDialog,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElOption,
  ElRadio,
  ElSelect,
  ElTable,
  ElTableColumn,
  ElTag,
} from 'element-plus';

import {
  getDataSet,
  getDataSetByCode,
  getSimpleDataSetList,
  testDataSet,
} from '#/api/report/ajreport/data-set';
import {
  designPrint,
  getPrint,
  getPrintData,
  getPrintDataSet,
} from '#/api/report/ajreport/print';

import PropertyPanel from './modules/property-panel.vue';

/**
 * 打印模板设计器（隐藏路由 /report/aj/print/designer?id=）：Ant Design Vue 外壳与属性面板，HiPrint 画布在宿主 iframe 里。
 * 需要模板设计权限（隐藏路由不挂权限，进入后先用宿主的权限校验，没有权限不取详情、不加载画布）。
 * 取到模板后才创建宿主 iframe、加载运行时（部署配置，未配置时拒绝加载）。
 * 导入 JSON 只在浏览器解析并替换画布，点「保存」才入库；保存带版本号，冲突时提示刷新。
 * 可选关联一个数据集（同 Word、PDF：可选列表只有开启的，已关联但停用的保留），字段来自数据集结果样例与试查结果；
 * 试查已保存的关联走模板取数接口，未保存的新选择走数据集测试预览（沿用数据集的权限）
 */
defineOptions({ name: 'ReportAjPrintDesigner' });

const DESIGN_PERMISSION = AJ_PERMISSION.PRINT.design;
/** 未保存的数据集试查走数据集测试预览：要能读取定义（查询），并能测试预览（新增或修改） */
const DATA_SET_QUERY_PERMISSION = 'report:aj:data-set:query';
const DATA_SET_TEST_PERMISSIONS = [
  'report:aj:data-set:create',
  'report:aj:data-set:update',
];

const route = useRoute();
const router = useRouter();
const { hasAccessByCodes } = useAccess();

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5];
const ZOOM_OPTIONS = ZOOMS.map((item) => ({
  label: `${item * 100}%`,
  value: item,
}));

const template = ref<AjPrintRespVO>();
const version = ref(0);
const loading = ref(false);
const ready = ref(false);
const saving = ref(false);
const dirty = ref(false);
const errorMessage = ref('');
const droppedKeys = ref<string[]>([]);
const selection = ref<DesignSelection | null>(null);
const panelOptions = ref<Record<string, any>>({});
const history = ref({ canRedo: false, canUndo: false });
const zoom = ref(1);
const canvasRef = ref<HTMLElement>();
const fileRef = ref<HTMLInputElement>();
let designer: null | PrintDesigner = null;
// 当前模板的请求（读取、画布加载、保存）：换模板或离开页面时作废，之前的请求返回后丢弃（不中止底层请求）
let loadAbort = new AbortController();

/** 管理端接口的错误已由全局拦截器提示；本地错误（含运行时、内容校验）需要页面自己提示 */
function shouldNotify(error: unknown) {
  return (
    error instanceof Error &&
    !(error as { isAxiosError?: boolean }).isAxiosError
  );
}

/** 错误文案：只有 Error 有可读的 message，管理端接口错误对象宿主已提示 */
function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

// ========== 字段 ==========

interface FieldGroup {
  empty: string;
  fields: { label: string; value: string }[];
  key: string;
  label: string;
}
const sample = ref<PrintSampleData>({}); // 样例数据：只在本页内存，用来列出可绑定字段；不保存、不发后端
const sampleFields = computed(() => collectPrintSampleFields(sample.value));
const sampleDialogVisible = ref(false);
const sampleDraft = ref('{}');
const fieldGroupsOpen = ref<(number | string)[]>(['dataSet', 'sample']);

/** 打开样例弹窗 */
function openSampleDialog() {
  sampleDraft.value = JSON.stringify(sample.value, null, 2);
  sampleDialogVisible.value = true;
}

/** 应用样例 */
function applySample() {
  try {
    sample.value = parsePrintSample(sampleDraft.value);
    sampleDialogVisible.value = false;
  } catch (error) {
    // 不合法时提示原因，保留原来的字段
    ElMessage.error(errorText(error, String(error)));
  }
}

// ========== 数据集 ==========

const dataSetOptions = ref<AjDataSetRespVO[]>([]); // 可选的数据集（仅开启的）
const setCode = ref(''); // 当前选择的数据集编码，空为不关联
const dataSetMeta = ref<AjDataSetCodeRespVO | null>(null); // 字段、查询参数
const dataSetLoading = ref(false);
const tryVisible = ref(false);
const tryLoading = ref(false);
const tryParams = ref<
  { description?: string; name: string; required?: boolean; value: string }[]
>([]);
const tryRows = ref<null | Record<string, any>[]>(null); // 试查结果；null 为还没试查
// 当前数据集的请求（字段与参数、试查）：切换数据集时作废，上一次还没返回的请求返回后丢弃（不中止底层请求）
let dataSetAbort = new AbortController();

const unavailableSetCode = computed(() => {
  const saved = template.value?.setCode;
  return saved && !dataSetOptions.value.some((item) => item.code === saved)
    ? saved
    : '';
}); // 已保存、但不在可选列表里的关联（停用或不可选）：不重新选择就保留，保存时原样带回
const isSavedDataSet = computed(
  () => !!setCode.value && setCode.value === template.value?.setCode,
); // 当前选择与库里保存的关联一致：试查走模板取数接口
const dataSetTitle = computed(() =>
  dataSetMeta.value
    ? `${dataSetMeta.value.name}（${setCode.value}）`
    : setCode.value,
);
const dataSetFields = computed(() =>
  setCode.value
    ? collectPrintDataSetFields(dataSetMeta.value?.sampleFields, tryRows.value)
    : collectPrintSampleFields(undefined),
);

/** 加载可选的数据集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || [];
  } catch {
    dataSetOptions.value = [];
  }
}

/**
 * 加载数据集的字段与参数：已保存的关联按模板读取（停用的也能读到），新选择按编码读取；失败时为空，不影响保存
 */
async function loadDataSetMeta() {
  dataSetAbort.abort();
  dataSetAbort = new AbortController();
  const signal = dataSetAbort.signal;
  dataSetMeta.value = null;
  tryRows.value = null;
  // 上一个数据集的试查已作废，它的 finally 不会复位：这里放开试查
  tryLoading.value = false;
  // 清空选择时立即结束加载：上一次请求已作废，它的 finally 不会复位
  if (!setCode.value) {
    dataSetLoading.value = false;
    return;
  }
  dataSetLoading.value = true;
  try {
    const result = isSavedDataSet.value
      ? await getPrintDataSet(template.value!.id!)
      : await getDataSetByCode(setCode.value);
    if (!signal.aborted) {
      dataSetMeta.value = result || null;
    }
  } catch {
    // 接口错误宿主已提示
  } finally {
    if (!signal.aborted) {
      dataSetLoading.value = false;
    }
  }
}

/** 数据集的显示名：可选列表里的为「名称（编码）」，不在列表里的为已停用或不可选 */
function dataSetLabel(code: string) {
  const option = dataSetOptions.value.find((item) => item.code === code);
  if (option) {
    return `${option.name}（${code}）`;
  }
  return code === unavailableSetCode.value
    ? `${code}（已停用或不可选，保存时保留关联）`
    : code;
}

const dataSetVisible = ref(false); // 数据集管理弹窗
const dataSetDraft = ref(''); // 弹窗里的选择：点「确定」才应用，取消不改当前关联

/** 打开数据集管理：从当前关联开始选 */
function openDataSetDialog() {
  dataSetDraft.value = setCode.value;
  dataSetVisible.value = true;
}

/** 应用弹窗里的选择：有变化才标记未保存、重新加载字段，并展开数据集字段；画布里已绑定的字段保持不变 */
function applyDataSet() {
  dataSetVisible.value = false;
  if (dataSetDraft.value === setCode.value) {
    return;
  }
  setCode.value = dataSetDraft.value || '';
  if (setCode.value && !fieldGroupsOpen.value.includes('dataSet')) {
    fieldGroupsOpen.value.push('dataSet');
  }
  markDirty();
  void loadDataSetMeta();
}

/** 打开试查：参数默认值为数据集的示例值 */
function openTryDialog() {
  tryParams.value = (dataSetMeta.value?.dataSetParams || []).map((param) => ({
    description: param.description,
    name: param.name,
    required: param.required,
    value: param.sampleValue ?? '',
  }));
  tryVisible.value = true;
}

const tryColumns = computed<string[]>(() => {
  const columns = new Set<string>();
  for (const row of (tryRows.value || []).slice(0, 20)) {
    Object.keys(row).forEach((key) => columns.add(key));
  }
  return [...columns];
}); // 试查结果的列：前 20 行字段的并集

/** 试查结果的单元格：对象、数组转成 JSON 文本；字段名含「.」时按键取值，不按路径取值 */
function tryCellText(row: Record<string, any>, column: string) {
  const value = row[column];
  return value !== null && typeof value === 'object'
    ? JSON.stringify(value)
    : value;
}

/** 试查：已保存的关联按模板取数；未保存的新选择用数据集测试预览，沿用数据集的权限 */
async function handleTry() {
  if (!setCode.value || tryLoading.value) {
    return;
  }
  const values = Object.fromEntries(
    tryParams.value.map((param) => [param.name, param.value]),
  );
  // 换模板、换数据集时作废：本次结果、提示与 finally 都不再影响之后的试查
  const signal = dataSetAbort.signal;
  tryLoading.value = true;
  try {
    let rows: Record<string, any>[];
    if (isSavedDataSet.value) {
      // 带上本页已知的版本号（打开或上次保存的）：模板在别处被修改后服务端拒绝，提示重新打开
      rows = await getPrintData({
        id: template.value!.id!,
        setParam: JSON.stringify({ [setCode.value]: values }),
        version: version.value,
      });
    } else {
      if (
        !hasAccessByCodes([DATA_SET_QUERY_PERMISSION]) ||
        !hasAccessByCodes(DATA_SET_TEST_PERMISSIONS)
      ) {
        ElMessage.warning(
          '当前选择尚未保存：需要数据集查询及新增或修改权限才能试查，也可以先保存再试查',
        );
        return;
      }
      const option = dataSetOptions.value.find(
        (item) => item.code === setCode.value,
      );
      const detail = option ? await getDataSet(option.id) : null;
      if (signal.aborted) {
        return;
      }
      if (!detail) {
        ElMessage.warning('数据集不存在或不可选，请重新选择');
        return;
      }
      const result = await testDataSet({
        id: detail.id,
        params: (detail.params || []).map((param) => ({
          ...param,
          sampleValue: values[param.name] ?? param.sampleValue,
        })),
        query: detail.query,
        sourceCode: detail.sourceCode,
        transforms: detail.transforms || [],
        type: detail.type,
      });
      rows = result?.list || [];
    }
    if (!signal.aborted) {
      tryRows.value = rows || [];
    }
  } catch (error) {
    // 接口错误宿主已提示
    if (!signal.aborted && shouldNotify(error)) {
      ElMessage.error(errorText(error, '试查失败'));
    }
  } finally {
    // 已作废的试查不复位：换数据集、换模板时已同步放开
    if (!signal.aborted) {
      tryLoading.value = false;
    }
  }
}

const fieldGroups = computed<FieldGroup[]>(() => {
  const groups: FieldGroup[] = [];
  if (setCode.value) {
    groups.push({
      empty: '数据集没有结果样例，点「试查」列出字段',
      fields:
        dataSetFields.value.fields.length > 0
          ? [
              ...Object.keys(dataSetFields.value.tables).map((path) => ({
                label:
                  path === PRINT_DATA_SET_ROWS_FIELD
                    ? `${path}（表格：数据集全部行）`
                    : `${path}（表格：全部行）`,
                value: path,
              })),
              ...dataSetFields.value.fields,
            ]
          : [],
      key: 'dataSet',
      label: `数据集：${dataSetTitle.value}`,
    });
  }
  groups.push({
    empty: '样例里没有可绑定的字段，点「编辑样例 JSON」',
    fields: [
      ...Object.keys(sampleFields.value.tables).map((path) => ({
        label: `${path}（表格：全部行）`,
        value: path,
      })),
      ...sampleFields.value.fields,
    ],
    key: 'sample',
    label: '样例数据',
  });
  return groups;
}); // 字段分组：数据集在前；明细数组（表格）在前，其余字段按 a.b 路径

const fieldOptions = computed(() => {
  const seen = new Set<string>();
  return fieldGroups.value
    .flatMap((group) => group.fields)
    .filter((field) => !seen.has(field.value) && seen.add(field.value))
    .map((field) => ({ ...field, label: `${field.label} · ${field.value}` }));
}); // 属性面板的字段下拉：同一字段只列一次

/** 明细表格的列：样例优先，其次数据集（两者都是无原型对象，按路径取不会命中原型属性） */
function tableColumns(path: unknown): string[] | undefined {
  if (typeof path !== 'string') {
    return undefined;
  }
  return sampleFields.value.tables[path] || dataSetFields.value.tables[path];
}

const columnFieldOptions = computed(() =>
  (tableColumns(selection.value?.options.field) || []).map((field) => ({
    label: field,
    value: field,
  })),
); // 表格列字段：选中表格绑定的明细数组的行内字段

/** 字段转画布元素 */
function fieldPayload(field: { label: string; value: string }) {
  // 情况一：明细数组，生成表格，最多带 6 列
  const setFields = tableColumns(field.value);
  if (setFields) {
    const names = setFields.slice(0, 6);
    return {
      options: {
        field: field.value,
        width: 400,
        // 没有字段样例时给一列未绑定字段的占位列（不写 field 键）
        columns: [
          names.length > 0
            ? names.map((name) => ({
                field: name,
                title: name,
                width: Math.floor(400 / names.length),
              }))
            : [{ title: '列 1', width: 400 }],
        ],
      } as Record<string, any>,
      type: 'table' as DesignElementType,
    };
  }
  // 情况二：其余字段，生成绑定字段的文本
  const title = field.label.split('（')[0] ?? field.value;
  return {
    options: { field: field.value, title, width: 160 } as Record<string, any>,
    type: 'text' as DesignElementType,
  };
}

/** 点击字段与拖入画布使用同一份元素类型与属性 */
function handleFieldAdd(field: { label: string; value: string }) {
  const payload = fieldPayload(field);
  handleAdd(payload.type, payload.options);
}

// ========== 画布 ==========

/** 同步面板属性与撤销、重做状态 */
function refreshState() {
  if (!designer) {
    return;
  }
  panelOptions.value = designer.getPanelOptions();
  history.value = designer.historyState();
}

/** 保存期间又有修改：保存开始时复位，保存中画布变化时置上；保存成功时没有新修改才清除未保存标记 */
let editedWhileSaving = false;

/** 标记未保存 */
function markDirty() {
  if (saving.value) {
    editedWhileSaving = true;
  }
  dirty.value = true;
}

/** 画布变化 */
function handleChange() {
  markDirty();
  refreshState();
}

/** 换模板（未保存修改已在路由守卫确认）：作废旧模板的请求、回收旧画布，清掉旧模板的状态，回到刚打开时的状态 */
function resetTemplate() {
  loadAbort.abort();
  dataSetAbort.abort();
  dataSetAbort = new AbortController();
  designer?.destroy();
  designer = null;
  template.value = undefined;
  version.value = 0;
  loading.value = false;
  ready.value = false;
  saving.value = false;
  dirty.value = false;
  editedWhileSaving = false;
  errorMessage.value = '';
  droppedKeys.value = [];
  selection.value = null;
  panelOptions.value = {};
  history.value = { canRedo: false, canUndo: false };
  zoom.value = 1;
  sample.value = {};
  sampleDialogVisible.value = false;
  fieldGroupsOpen.value = ['dataSet', 'sample'];
  setCode.value = '';
  dataSetMeta.value = null;
  dataSetLoading.value = false;
  dataSetVisible.value = false;
  tryVisible.value = false;
  tryLoading.value = false;
  tryRows.value = null;
}

/** 加载模板 */
async function loadTemplate() {
  loadAbort.abort();
  loadAbort = new AbortController();
  const signal = loadAbort.signal;
  // 校验设计权限：没有权限不取详情、不加载画布
  if (!hasAccessByCodes([DESIGN_PERMISSION])) {
    errorMessage.value = '没有打印模板设计权限，不能打开设计器';
    return;
  }
  const id = parseId(route.query.id);
  if (!id) {
    errorMessage.value = '缺少模板编号';
    return;
  }
  // 读取模板
  loading.value = true;
  try {
    const result = await getPrint(id);
    if (signal.aborted) {
      return;
    }
    if (!result) {
      errorMessage.value = '打印模板不存在';
      return;
    }
    template.value = result;
    version.value = result.version ?? 0;
    // 数据集：先取可选列表，再加载已保存关联的字段与参数（不阻塞画布）
    setCode.value = result.setCode || '';
    void loadDataSetOptions().then(() => {
      if (!signal.aborted) {
        return loadDataSetMeta();
      }
    });
    // 校验内容后再创建画布
    const content = validatePrintContent(JSON.parse(result.content || '{}'));
    const runtime = getConfiguredHiprintRuntime();
    const current = new PrintDesigner(canvasRef.value!, runtime, {
      onChange: handleChange,
      onSelect: (value) => {
        selection.value = value;
        refreshState();
      },
    });
    designer = current;
    await current.mount(content);
    // 加载期间换了模板或离开页面：旧画布已回收
    if (signal.aborted) {
      return;
    }
    droppedKeys.value = [...current.droppedKeys];
    ready.value = true;
    refreshState();
  } catch (error) {
    if (signal.aborted) {
      return;
    }
    errorMessage.value = errorText(error, '打印模板读取失败');
  } finally {
    if (!signal.aborted) {
      loading.value = false;
    }
  }
}

/** 属性面板的修改转交画布 */
function handleOption(key: string, value: any) {
  return designer?.setOption(key, value);
}

/** 修改元素位置和尺寸 */
function handleGeometry(patch: {
  height?: number;
  left?: number;
  top?: number;
  width?: number;
}) {
  return designer?.setGeometry(patch);
}

/** 修改表格列 */
function handleColumns(columns: any[][]) {
  return designer?.setColumns(columns);
}

/** 修改面板属性 */
function handlePanel(patch: Record<string, any>) {
  return designer?.setPanelOptions(patch);
}

/** 删除选中的元素 */
function handleDelete() {
  return designer?.deleteSelected();
}

/** 添加元素 */
function handleAdd(type: DesignElementType, options?: Record<string, any>) {
  if (!ready.value) {
    return;
  }
  designer?.addElement(type, options);
}

/** 拖拽开始：写入元素类型与属性，由画布 drop 时读取 */
function handleDragStart(
  event: DragEvent,
  payload: { options?: Record<string, any>; type: string },
) {
  event.dataTransfer?.setData(
    'application/x-aj-print-element',
    JSON.stringify(payload),
  );
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'copy';
  }
}

/** 撤销 */
function handleUndo() {
  return designer?.undo();
}

/** 重做 */
function handleRedo() {
  return designer?.redo();
}

/** 缩放画布 */
function handleZoom(value: any) {
  return designer?.zoom(Number(value));
}

// ========== 导入导出、保存 ==========

/** 导出模板 */
function handleExport() {
  if (!designer || !template.value) {
    return;
  }
  try {
    downloadPrintFile(designer.getContent(), {
      code: template.value.code,
      name: template.value.name,
    });
  } catch (error) {
    ElMessage.error(errorText(error, String(error)));
  }
}

/** 导入模板 */
async function handleImport(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  const current = designer;
  if (!file || !current) {
    return;
  }
  // 浏览器内解析与结构检查，只替换画布；点「保存」才入库
  try {
    const parsed = await parsePrintFile(file);
    // 解析期间换了模板：不导入到新模板
    if (designer !== current) {
      return;
    }
    droppedKeys.value = current.replace(parsed.content);
    parsed.warnings.forEach((item) => ElMessage.warning(item));
    markDirty();
    selection.value = null;
    refreshState();
    ElMessage.success('已导入到画布，点「保存」才会入库');
  } catch (error) {
    ElMessage.error(`导入失败：${errorText(error, String(error))}`);
  }
}

/** 保存模板 */
async function handleSave() {
  // 保存中不再进入：按钮 loading 与 Ctrl+S 共用
  if (saving.value || !ready.value || !designer || !template.value) {
    return;
  }
  // 取开始保存时的画布快照
  let content;
  try {
    content = designer.getContent();
  } catch (error) {
    ElMessage.error(`模板内容不合法：${errorText(error, String(error))}`);
    return;
  }
  editedWhileSaving = false;
  const signal = loadAbort.signal;
  saving.value = true;
  try {
    const current = template.value;
    // 数据集：空串解除关联
    const savingSetCode = setCode.value || '';
    // 只保存版式和数据集关联；名称、备注在列表的编辑弹窗里改，与这里共用版本号
    const savedVersion = await designPrint({
      content: JSON.stringify(content),
      id: current.id!,
      setCode: savingSetCode,
      version: version.value,
    });
    // 保存期间换了模板：结果属于旧模板，不再更新页面
    if (signal.aborted) {
      return;
    }
    version.value = savedVersion;
    // 记下已保存的关联，之后试查走模板取数（选项编码取自数据集列表）
    template.value = { ...current, setCode: savingSetCode || undefined };
    droppedKeys.value = [];
    // 保存期间没有新修改，才清除未保存标记
    if (editedWhileSaving) {
      ElMessage.warning('已保存开始保存时的内容；保存期间的修改尚未保存');
    } else {
      dirty.value = false;
      ElMessage.success('保存成功');
    }
  } catch (error) {
    // 版本冲突等接口错误宿主已提示
    if (!signal.aborted && shouldNotify(error)) {
      ElMessage.error(errorText(error, '保存失败'));
    }
  } finally {
    if (!signal.aborted) {
      saving.value = false;
    }
  }
}

/** 预览已保存版本 */
function openPreview() {
  if (!template.value) {
    return;
  }
  if (dirty.value) {
    ElMessage.warning('预览的是已保存的版本，当前修改尚未保存');
  }
  const target = router.resolve({
    path: getReportPagePath(AJ_REPORT_TYPE.PRINT, 'viewer'),
    query: { id: template.value.id },
  });
  openWindow(target.href);
}

/** 快捷键 Ctrl / Cmd + S 保存 */
function handleKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    void handleSave();
  }
}

/** 有未保存修改时，关闭或刷新页面前提示 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!dirty.value) {
    return;
  }
  event.preventDefault();
  event.returnValue = '';
}

/** 同一标签页改 query.id（含浏览器前进、后退）时组件复用、不重新挂载：回收旧画布、清掉旧模板后按新编号重新加载 */
watch(
  () => route.query.id,
  () => {
    resetTemplate();
    void loadTemplate();
  },
);

/** 初始化 */
onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('beforeunload', handleBeforeUnload);
  void loadTemplate();
});

/** 同一标签页换模板（改 query.id，含浏览器前进、后退）：有未保存修改时先确认，取消则不换模板、保留画布 */
onBeforeRouteUpdate(async (to, from) => {
  if (to.query.id === from.query.id || !dirty.value) {
    return true;
  }
  try {
    await confirm({
      content: '当前模板有未保存的修改，切换后将丢失，确定切换吗？',
    });
  } catch {
    return false;
  }
  return true;
});

/** 卸载 */
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('beforeunload', handleBeforeUnload);
  loadAbort.abort();
  dataSetAbort.abort();
  designer?.destroy();
  designer = null;
});
</script>

<template>
  <!-- 整页三栏：左侧元素与字段、中间画布、右侧属性面板，各自滚动 -->
  <div class="bg-background flex h-screen w-full flex-col overflow-hidden">
    <div
      class="bg-card border-border flex h-[52px] flex-none items-center justify-between border-b px-3"
    >
      <div class="flex min-w-0 items-center text-[15px] font-semibold">
        <IconifyIcon class="mr-1.5" icon="ep:printer" />
        <span class="truncate">
          {{
            template ? `${template.name}（${template.code}）` : '打印模板设计器'
          }}
        </span>
        <ElTag v-if="template" class="!ml-2">版本 {{ version }}</ElTag>
        <ElTag v-if="dirty" class="!ml-1.5" type="warning">未保存</ElTag>
      </div>
      <div class="flex items-center gap-1.5">
        <ElButtonGroup>
          <ElButton
            :disabled="!ready || !history.canUndo"
            title="撤销"
            @click="handleUndo"
          >
            <IconifyIcon class="inline-block" icon="ep:refresh-left" />
          </ElButton>
          <ElButton
            :disabled="!ready || !history.canRedo"
            title="重做"
            @click="handleRedo"
          >
            <IconifyIcon class="inline-block" icon="ep:refresh-right" />
          </ElButton>
        </ElButtonGroup>
        <ElSelect
          v-model="zoom"
          :disabled="!ready"
          style="width: 100px"
          @change="handleZoom"
        >
          <ElOption
            v-for="item in ZOOM_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
        <ElButton :disabled="!ready" @click="fileRef?.click()">
          <IconifyIcon class="mr-1 inline-block" icon="ep:upload" />
          导入 JSON
        </ElButton>
        <input
          ref="fileRef"
          accept=".json,application/json"
          class="hidden"
          type="file"
          @change="handleImport"
        />
        <ElButton :disabled="!ready" @click="handleExport">
          <IconifyIcon class="mr-1 inline-block" icon="ep:download" />
          导出 JSON
        </ElButton>
        <ElButton :disabled="!template" @click="openPreview">
          <IconifyIcon class="mr-1 inline-block" icon="ep:view" />
          预览（已保存版本）
        </ElButton>
        <ElButton
          :disabled="!ready"
          :loading="saving"
          type="primary"
          @click="handleSave"
        >
          <IconifyIcon class="mr-1 inline-block" icon="ep:check" />
          保存
        </ElButton>
      </div>
    </div>
    <ElAlert
      v-if="errorMessage"
      :title="errorMessage"
      :closable="false"
      class="!rounded-none"
      show-icon
      type="error"
    />
    <ElAlert
      v-if="droppedKeys.length > 0"
      :closable="false"
      :title="`以下属性不在允许清单里，未交给引擎，保存后不再保留：${droppedKeys.slice(0, 6).join('，')}${droppedKeys.length > 6 ? ` 等 ${droppedKeys.length} 项` : ''}`"
      class="!rounded-none"
      show-icon
      type="warning"
    />
    <div class="flex min-h-0 flex-1">
      <div
        class="bg-card border-border w-[230px] flex-none overflow-auto border-r px-3 py-2"
      >
        <div class="text-muted-foreground mb-1.5 mt-2.5 text-xs font-semibold">
          元素（拖入画布或点击添加）
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <div
            v-for="item in DESIGN_ELEMENT_TYPES"
            :key="item.type"
            :class="{ 'pointer-events-none opacity-50': !ready }"
            :data-type="item.type"
            class="border-border hover:border-primary hover:text-primary flex cursor-grab items-center gap-1.5 rounded border px-2 py-1.5 text-[13px]"
            draggable="true"
            @click="handleAdd(item.type)"
            @dragstart="
              (event: DragEvent) => handleDragStart(event, { type: item.type })
            "
          >
            <IconifyIcon class="text-lg" :icon="item.icon" />
            <span>{{ item.title }}</span>
          </div>
        </div>
        <div
          class="text-muted-foreground mb-1.5 mt-2.5 flex items-center text-xs font-semibold"
        >
          <ElButton
            :disabled="!ready"
            class="!px-0"
            data-testid="aj-print-dataset-manage"
            size="small"
            type="primary"
            link
            @click="openDataSetDialog"
          >
            <IconifyIcon class="mr-1 inline-block" icon="ep:coin" />
            数据集管理
          </ElButton>
          <ElButton
            :disabled="!ready || !setCode || dataSetLoading"
            class="!ml-2 !px-0"
            data-testid="aj-print-dataset-try"
            size="small"
            type="primary"
            link
            @click="openTryDialog"
          >
            试查
          </ElButton>
        </div>
        <div
          class="text-muted-foreground text-xs"
          data-testid="aj-print-dataset-current"
        >
          {{
            setCode
              ? dataSetLabel(setCode)
              : '不关联：数据由业务传入（可选关联一个）'
          }}
        </div>
        <div class="text-muted-foreground mb-1.5 mt-2.5 text-xs font-semibold">
          字段（单击或拖入画布，生成绑定的元素或明细表格）
          <ElButton
            class="!px-1"
            size="small"
            type="primary"
            link
            @click="openSampleDialog"
          >
            编辑样例 JSON
          </ElButton>
        </div>
        <ElCollapse v-model="fieldGroupsOpen">
          <ElCollapseItem
            v-for="group in fieldGroups"
            :key="group.key"
            :name="group.key"
            :title="group.label"
          >
            <div
              v-if="group.fields.length === 0"
              class="text-muted-foreground text-xs"
            >
              {{ group.empty }}
            </div>
            <div
              v-for="field in group.fields"
              :key="field.value"
              class="hover:bg-accent flex cursor-grab justify-between gap-1.5 rounded-sm px-1 py-[3px] text-xs"
              draggable="true"
              @click="handleFieldAdd(field)"
              @dragstart="
                (event: DragEvent) =>
                  handleDragStart(event, fieldPayload(field))
              "
            >
              <span class="truncate">{{ field.label }}</span>
              <span class="text-muted-foreground max-w-[50%] truncate">
                {{ field.value }}
              </span>
            </div>
          </ElCollapseItem>
        </ElCollapse>
      </div>
      <div class="relative min-w-0 flex-1">
        <div ref="canvasRef" class="size-full"></div>
        <div
          v-if="loading"
          v-loading="true"
          class="bg-background/60 absolute inset-0"
        ></div>
      </div>
      <div
        class="bg-card border-border w-[320px] flex-none overflow-auto border-l"
      >
        <PropertyPanel
          v-if="ready"
          :column-field-options="columnFieldOptions"
          :field-options="fieldOptions"
          :panel-options="panelOptions"
          :selection="selection"
          @columns="handleColumns"
          @delete="handleDelete"
          @geometry="handleGeometry"
          @option="handleOption"
          @panel="handlePanel"
        />
      </div>
    </div>
    <ElDialog v-model="sampleDialogVisible" title="样例 JSON" :width="640">
      <div class="text-muted-foreground mb-2 text-xs">
        对象为单份，对象数组为批量；嵌套对象按「a.b」绑定，数组字段作为表格（明细）。样例只用于列出字段，不保存、不发后端。
      </div>
      <ElInput v-model="sampleDraft" type="textarea" :rows="16" />
      <template #footer>
        <ElButton @click="sampleDialogVisible = false">取 消</ElButton>
        <ElButton type="primary" @click="applySample">应 用</ElButton>
      </template>
    </ElDialog>
    <!-- 数据集管理（同 Word、PDF 的弹窗）：本版单选一个，点「确定」才应用到设计器，点「保存」才写库 -->
    <ElDialog v-model="dataSetVisible" title="数据集管理" :width="640">
      <div class="mb-2 flex items-center gap-1.5 text-[13px]">
        <span>关联：</span>
        <ElTag
          v-if="dataSetDraft"
          :type="
            dataSetOptions.some((item) => item.code === dataSetDraft)
              ? 'primary'
              : 'info'
          "
          data-testid="aj-print-dataset-draft"
        >
          {{ dataSetLabel(dataSetDraft) }}
        </ElTag>
        <span v-else class="text-muted-foreground text-xs">
          不关联：数据由业务传入
        </span>
        <ElButton
          v-if="dataSetDraft"
          data-testid="aj-print-dataset-unbind"
          size="small"
          type="danger"
          link
          @click="dataSetDraft = ''"
        >
          解除关联
        </ElButton>
      </div>
      <ElTable
        :data="dataSetOptions"
        class="w-full"
        data-testid="aj-print-dataset-table"
        max-height="50vh"
        row-key="code"
        size="small"
        @row-click="(row: Record<string, any>) => (dataSetDraft = row.code)"
      >
        <ElTableColumn width="55">
          <template #default="{ row }">
            <ElRadio
              :aria-label="row.code"
              :data-testid="`aj-print-dataset-radio-${row.code}`"
              :model-value="dataSetDraft"
              :value="row.code"
              @change="dataSetDraft = row.code"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="数据集名称" prop="name" width="140" />
        <ElTableColumn label="数据集描述" prop="description" width="180" />
        <ElTableColumn
          label="数据集编码"
          min-width="140"
          prop="code"
          show-overflow-tooltip
        />
      </ElTable>
      <template #footer>
        <ElButton
          data-testid="aj-print-dataset-cancel"
          @click="dataSetVisible = false"
        >
          取 消
        </ElButton>
        <ElButton
          data-testid="aj-print-dataset-confirm"
          type="primary"
          @click="applyDataSet"
        >
          确定
        </ElButton>
      </template>
    </ElDialog>
    <ElDialog
      v-model="tryVisible"
      :title="`试查数据集：${dataSetTitle}`"
      :width="760"
    >
      <div class="text-muted-foreground mb-2 text-xs">
        {{
          isSavedDataSet
            ? '按已保存的关联取数，同预览、打印。'
            : '当前选择尚未保存：用数据集的测试预览取数，需要数据集查询及新增或修改权限，参数值作为示例值。'
        }}
        结果只用于列出字段，不保存。
      </div>
      <ElForm v-if="tryParams.length > 0" label-width="110px" @submit.prevent>
        <ElFormItem
          v-for="param in tryParams"
          :key="param.name"
          :label="param.name"
          :required="param.required"
        >
          <ElInput
            v-model="param.value"
            :placeholder="param.description || ''"
          />
        </ElFormItem>
      </ElForm>
      <div class="mb-2 flex items-center gap-2">
        <ElButton :loading="tryLoading" type="primary" @click="handleTry">
          查询
        </ElButton>
        <span v-if="tryRows" class="text-muted-foreground text-xs">
          共 {{ tryRows.length }} 行{{
            tryRows.length > 20 ? '，下表只列前 20 行' : ''
          }}
        </span>
      </div>
      <ElTable
        v-if="tryRows && tryRows.length > 0"
        :data="tryRows.slice(0, 20)"
        border
        max-height="320"
        size="small"
      >
        <ElTableColumn
          v-for="column in tryColumns"
          :key="column"
          :label="column"
          show-overflow-tooltip
          width="120"
        >
          <template #default="{ row }">
            {{ tryCellText(row, column) }}
          </template>
        </ElTableColumn>
      </ElTable>
      <ElEmpty v-else-if="tryRows" description="查询结果为空" />
    </ElDialog>
  </div>
</template>
