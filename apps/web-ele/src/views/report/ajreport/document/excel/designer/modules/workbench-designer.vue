<script lang="ts" setup>
import type { TableInstance } from 'element-plus';

import type {
  AjExcelViewConfig,
  UniverWorkbenchBlocked,
  UniverWorkbenchContractSummary,
  UniverWorkbenchDataset,
} from '@vben/plugins/ajreport/runtime';

import type { BoundDataSet } from '../designer-shared';

import type {
  AjDataSetCodeRespVO,
  AjDataSetRespVO,
} from '#/api/report/ajreport/data-set';
import type {
  AjDocumentDesignReqVO,
  AjDocumentDesignRespVO,
} from '#/api/report/ajreport/document';

import {
  computed,
  defineAsyncComponent,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { IconifyIcon } from '@vben/icons';
import {
  AJ_PERMISSION,
  AJ_REPORT_TYPE,
  getReportPagePath,
} from '@vben/plugins/ajreport';
import {
  checkContract,
  getViewConfig,
  listSheets,
  parseSnapshot,
  setViewConfig,
  AjUniverSheetWorkbench as UniverSheetWorkbench,
} from '@vben/plugins/ajreport/runtime';
import { openWindow } from '@vben/utils';

import {
  ElButton,
  ElDialog,
  ElMessage,
  ElPopconfirm,
  ElResult,
  ElTable,
  ElTableColumn,
  ElTag,
  ElTooltip,
} from 'element-plus';

import {
  getDataSetByCode,
  getSimpleDataSetList,
} from '#/api/report/ajreport/data-set';
import {
  designDocument,
  getDocumentDesign,
} from '#/api/report/ajreport/document';

import {
  buildSetParams,
  findMergedLayoutCell,
  parseSetParam,
  shouldNotify,
} from '../designer-shared';
import { useExcelChart } from '../use-excel-chart';
import XlsxImportForm from './xlsx-import-form.vue';

/**
 * Excel 报表设计器（yudao-univer Workbench）：表格、左栏字段树与绑定项、右侧单元格属性由资源包的 sheets-workbench 入口提供，
 * 本页面是 AJ 宿主：顶部工具栏（返回、预览、保存、查看设置、导入 xlsx、插入图表、数据集管理）、图表设置、保存合同。
 * 保存的内容与原设计器相同：Univer 工作簿快照（custom.ajFormat、单元格 custom 的 expand / group / hideIf / auto、AjExcelChart 图表），
 * 原设计器、后台预览、匿名分享都能打开。没有配置工作台地址时用原设计器（designer/index.vue）。
 * 预览、导出（xlsx、pdf、docx）都在查看器里由服务端按库里保存的内容展开数据集后生成；浏览器不取数、不展开数据集。
 * 导入 xlsx 见 xlsx-import-form.vue：服务端或浏览器处理（资源包开放时），解析成功即替换整个工作簿；导入与保存互斥。
 * Excel 报表保存时按报表编码新增或更新，带版本号做乐观锁，另带详情返回的 reportId（防报表删除后同编码重建被旧设计器覆盖，同 Word、PDF 报表）。
 */
defineOptions({ name: 'ReportAjExcelWorkbenchDesigner' });

const ViewConfigDialog = defineAsyncComponent(
  () => import('./view-config-dialog.vue'),
);
const ChartPanel = defineAsyncComponent(() => import('./chart-panel.vue'));

const route = useRoute();
const router = useRouter();
const { hasAccessByCodes } = useAccess();

const hasDesignPermission = hasAccessByCodes([AJ_PERMISSION.DOCUMENT.design]);
const reportCode = route.query.reportCode as string | undefined;

const frameRef = ref<InstanceType<typeof UniverSheetWorkbench>>();
const importRef = ref<InstanceType<typeof XlsxImportForm>>();
const ready = ref(false); // 工作台已挂载：之前不允许保存、导入，避免保存空工作簿覆盖
const runtimeVersion = ref('');
const saving = ref(false);
const importing = ref(false); // 导入进行中：解析、挂载（见 xlsx-import-form）
const busy = computed(() => saving.value || importing.value); // 保存或导入进行中：不能切换到经典设计器（整页跳转会丢下进行中的保存、导入）
const reportName = ref(''); // 报表管理里的报表名称，显示在工具栏
// 报表版本号：取自详情（还没有保存过内容时也有，可能是 0，0 是合法值），改基本信息和保存设计共用；保存必须带回做乐观锁，保存成功后更新为返回的新版本号；冲突时后端拒绝、不更新
let excelVersion: null | number = null;
// 详情返回的报表编号：保存时带回，报表删除后同编码重建时后端拒绝旧页面的保存；加载失败时为空，不允许保存
let reportId: null | number = null;

const {
  currentChart,
  insertChart,
  removeCurrentChart,
  selectChart,
  syncChartData,
  updateCurrentChart,
  useSelectionAsChartRange,
} = useExcelChart(() => frameRef.value); // 图表：当前选中的图表（点击表格里的图表选中）；没有选中时不显示图表设置

const dataSetOptions = ref<AjDataSetRespVO[]>([]); // 可选的数据集（仅开启的）
const dataSetVisible = ref(false); // 数据集选择弹窗
const dataSetSelection = ref<string[]>([]); // 弹窗里勾选的数据集编码
const addableTableRef = ref<TableInstance>();
const dataSet = ref<BoundDataSet[]>([]);
// 还没加入的可选数据集（computed：引用稳定，表格的勾选不会因为重新渲染被清空）
const addableDataSets = computed(() =>
  dataSetOptions.value.filter(
    (item) => !dataSet.value.some((added) => added.code === item.code),
  ),
);
let savedSetParam: Record<string, any> = {}; // 库里保存的查询参数：不可选的数据集保存时原样带回
// 查看设置：打开时从工作簿快照的 custom 取出，保存时写回；没有设置时不写，同旧报表
const viewConfig = ref<AjExcelViewConfig>({});
const viewConfigVisible = ref(false);
const viewConfigLoaded = ref(false); // 首次打开时才渲染（加载）弹窗组件，之后关闭时保留
const sheets = ref<{ id: string; name: string }[]>([]); // 打开查看设置时工作台里的工作表，展示分页选择用

const debug = reactive<{
  blocked: UniverWorkbenchBlocked[];
  lastPayload: AjDocumentDesignReqVO | null;
  lastSummary: null | UniverWorkbenchContractSummary;
}>({ lastPayload: null, lastSummary: null, blocked: [] }); // 开发环境的调试信息（只读）：最近一次的保存请求体、合同摘要、被拦截的组件命令
if (import.meta.env.DEV) {
  (window as any).__ajExcelWorkbench = { debug, frame: frameRef };
}

/** 字段树：已加入的数据集 → 工作台左栏（键为「数据集编码.字段」，不带示例值） */
function toWorkbenchDatasets(): UniverWorkbenchDataset[] {
  return dataSet.value.map((item) => ({
    code: item.code,
    name: item.name,
    fields: item.sampleFields ?? [],
    unavailable: item.unavailable,
  }));
}

watch(dataSet, () => frameRef.value?.setDatasets(toWorkbenchDatasets()), {
  deep: true,
});

/** 工作台挂载完成：之后才允许保存、导入 */
function onReady(info: { version: string }) {
  ready.value = true;
  runtimeVersion.value = info.version;
  // 挂载期间（含导入后重挂载）数据集有增删时，watch 推给的是旧实例或空句柄：就绪后按最新的数据集再推一次
  frameRef.value?.setDatasets(toWorkbenchDatasets());
}

/**
 * 图表设置与属性面板二选一：打开图表设置时收起工作台的属性面板（记下原来是否显示），关闭图表设置后按原状恢复。
 * 图表之间切换不变；重新挂载（导入）时不恢复，新实例默认显示属性面板
 */
let inspectorBeforeChart: boolean | null = null;
watch(
  () => currentChart.value !== null,
  (open) => {
    if (open) {
      inspectorBeforeChart = frameRef.value?.isInspectorOpen() ?? false;
      frameRef.value?.setInspectorOpen(false);
    } else if (inspectorBeforeChart !== null) {
      if (inspectorBeforeChart && ready.value) {
        frameRef.value?.setInspectorOpen(true);
      }
      inspectorBeforeChart = null;
    }
  },
);

/** 工作台拦截了组件里不支持的命令：记入调试信息并提示原因 */
function onBlocked(info: UniverWorkbenchBlocked) {
  debug.blocked.push(info);
  ElMessage.warning(info.reason);
}

/** 改用经典设计器（同一路由，带 designer=classic，整页打开以免两个表格组件同时在页面里）；保存、导入进行中不切换，同按钮 */
function openClassic() {
  if (busy.value) {
    return;
  }
  const href = router.resolve({
    path: route.path,
    query: { ...route.query, designer: 'classic' },
  }).href;
  window.location.assign(href);
}

/** 返回：有上一页时后退，否则回到数据报表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back();
  } else {
    router.push({ name: 'ReportAjDocument' });
  }
}

/** 创建工作台（导入 xlsx 后同样）：整个工作簿重新挂载，取消图表的选中；返回是否创建成功 */
async function createSheet(snapshot: null | Record<string, any>) {
  inspectorBeforeChart = null;
  currentChart.value = null;
  ready.value = false;
  try {
    await frameRef.value!.create(snapshot, toWorkbenchDatasets());
    return true;
  } catch (error) {
    // 加载失败时 AjUniverSheetWorkbench 已在组件内给出提示
    console.error(error);
    return false;
  }
}

/** 加载已保存的设计：先取数据集（字段树随工作台一起挂载），再创建工作台 */
async function design() {
  if (!reportCode) {
    ElMessage.error('缺少报表编码 reportCode');
    return;
  }
  let data: AjDocumentDesignRespVO | null;
  try {
    data = await getDocumentDesign(reportCode);
  } catch {
    // 请求失败时宿主已提示；不创建空表格，避免误保存覆盖
    return;
  }
  // 接口按库里报表的类型返回内容：不是 Excel 报表时不能当工作簿打开
  if (!data?.reportId || data.reportType !== AJ_REPORT_TYPE.EXCEL) {
    ElMessage.error('报表不存在或不是 Excel 报表');
    return;
  }
  reportId = data.reportId;
  excelVersion = data.version ?? null;
  reportName.value = data.reportName ?? '';
  // 还没有保存过内容时为空，工作台新建一个空工作簿
  let snapshot: null | Record<string, any>;
  try {
    snapshot = parseSnapshot(data.content);
  } catch {
    // 内容不是工作簿快照：不创建表格，避免误保存覆盖
    ElMessage.error('报表内容格式不正确，无法加载');
    return;
  }
  viewConfig.value = getViewConfig(snapshot) ?? {};
  savedSetParam = parseSetParam(data.setParam);
  for (const code of data.setCodes ?? []) {
    // 可选（开启）的数据集加载字段与参数；不在可选列表或加载失败的，保留绑定、标为不可选，不加载字段
    const available = dataSetOptions.value.some(
      (option) => option.code === code,
    );
    if (!available || !(await addDataSet(code))) {
      addUnavailableDataSet(code);
    }
  }
  await createSheet(snapshot);
}

/** 加入已登记但不可选的数据集：只有编码，不能拖入新字段；保存时连同保存的查询参数原样带回 */
function addUnavailableDataSet(code: string) {
  if (dataSet.value.some((item) => item.code === code)) {
    return;
  }
  dataSet.value.push({ code, name: code, type: '', unavailable: true });
}

/**
 * 导入 xlsx：按解析出的工作簿快照（服务端或浏览器处理，不落库）整个工作簿重新挂载（所有工作表、图片）；
 * 用户点保存才写库。查看设置、已加入的数据集保持不变。正在保存、工作台未就绪时不替换；
 * 导入的工作簿挂载失败时恢复导入前的内容（含未保存的修改）
 */
async function applyImport(snapshot: Record<string, any>): Promise<boolean> {
  if (saving.value || !ready.value) {
    ElMessage.warning('正在保存或表格还没就绪，请稍后再导入');
    return false;
  }
  let previous: null | Record<string, any>;
  try {
    await frameRef.value!.endEditing();
    previous = frameRef.value!.getSnapshot();
  } catch {
    previous = null;
  }
  if (await createSheet(snapshot)) {
    return true;
  }
  if (previous && (await createSheet(previous))) {
    ElMessage.error('导入的工作簿没能显示出来，已恢复导入前的内容');
  }
  return false;
}

/** 加载可选的数据集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || [];
  } catch {
    dataSetOptions.value = [];
  }
}

/**
 * 保存：提交工作簿快照，连同数据集编码、参数默认值、报表编号和版本号（同原设计器）。
 * 工作台未就绪、导入进行中（解析、挂载）不保存，同按钮；保存前检查 AJ 合同（checkContract），有问题时不保存
 */
async function save() {
  if (saving.value || importing.value || !ready.value) {
    return;
  }
  if (!reportCode || !reportId || excelVersion == null) {
    ElMessage.error('表格没有加载成功，不能保存');
    return;
  }
  saving.value = true;
  try {
    // 先提交正在编辑的单元格，再按表格当前的内容刷新图表数据后取快照
    await frameRef.value!.endEditing();
    syncChartData();
    const snapshot = frameRef.value!.getSnapshot();
    const summary = frameRef.value!.summarize(snapshot);
    debug.lastSummary = summary;
    const broken = checkContract(summary)[0];
    if (broken) {
      ElMessage.error(`${broken}，没有保存`);
      return;
    }
    // 合并的动态单元格后端只支持纵向扩展、不分组：不允许保存
    const unsupported = findMergedLayoutCell(snapshot);
    if (unsupported) {
      ElMessage.warning(
        `${unsupported} 是合并的动态单元格，只支持纵向扩展、不分组，请改为纵向、关闭分组或取消合并后再保存`,
      );
      return;
    }
    setViewConfig(snapshot, viewConfig.value);
    const setParams = buildSetParams(
      dataSet.value,
      savedSetParam,
      viewConfig.value,
    );
    const payload: AjDocumentDesignReqVO = {
      reportId,
      reportCode,
      setCodes: dataSet.value.map((item) => item.code),
      setParam: JSON.stringify(setParams),
      content: JSON.stringify(snapshot),
      version: excelVersion,
    };
    debug.lastPayload = payload;
    // 版本号或报表编号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖、不更新本地版本号
    excelVersion = await designDocument(payload);
    ElMessage.success('保存成功');
  } catch (error: unknown) {
    // 接口错误宿主已提示；表格未就绪等本地错误在此提示
    if (shouldNotify(error)) {
      ElMessage.error(error.message);
    }
  } finally {
    saving.value = false;
  }
}

/** 预览：新窗口打开查看器（服务端按库里保存的内容展开数据集，未保存的修改不在预览里） */
function preview() {
  const routeUrl = router.resolve({
    path: getReportPagePath(AJ_REPORT_TYPE.EXCEL, 'viewer'),
    query: { reportCode },
  });
  openWindow(routeUrl.href);
}

/** 可加入数据集表格的勾选变化 */
function onSelectionChange(rows: AjDataSetRespVO[]) {
  dataSetSelection.value = rows.map((row) => row.code);
}

/** 加入弹窗里勾选的数据集 */
async function addSelectedDataSets() {
  for (const code of dataSetSelection.value) {
    await addDataSet(code);
  }
  dataSetSelection.value = [];
  addableTableRef.value?.clearSelection();
}

/** 按数据集编码取字段与参数并加入；已加入的不重复加 */
async function addDataSet(setCode: string) {
  let data: AjDataSetCodeRespVO | null;
  try {
    data = (await getDataSetByCode(setCode)) || null;
  } catch {
    return false;
  }
  if (!data) {
    return false;
  }
  if (dataSet.value.some((item) => item.code === data.code)) {
    return true;
  }
  dataSet.value.push(data);
  return true;
}

/** 移除已加入的数据集 */
function removeDataSet(target: BoundDataSet) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code);
}

/** 打开查看设置：按工作台当前的工作表（含导入、新增、改名后未保存的）填充展示分页的工作表选项 */
function openViewConfig() {
  try {
    sheets.value = ready.value ? listSheets(frameRef.value?.getSnapshot()) : [];
  } catch {
    // 工作台未就绪：工作表选项为空，展示分页默认第一个可见的工作表
    sheets.value = [];
  }
  viewConfigLoaded.value = true;
  viewConfigVisible.value = true;
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return;
  }
  await loadDataSetOptions();
  await design();
});
</script>

<template>
  <div
    class="bg-background border-border box-border flex h-screen w-full flex-col overflow-hidden border"
  >
    <!-- 顶部：AJ 宿主工具栏 -->
    <div
      class="border-border box-border flex h-10 flex-none items-center border-b px-1.5"
    >
      <ElTooltip content="返回" placement="bottom-start">
        <ElButton
          link
          type="primary"
          size="small"
          class="text-foreground !text-lg"
          @click="goBack"
        >
          <IconifyIcon icon="ep:back" />
        </ElButton>
      </ElTooltip>
      <ElTooltip content="预览" placement="bottom-start">
        <ElButton
          link
          type="primary"
          size="small"
          class="text-foreground !text-lg"
          @click="preview"
        >
          <IconifyIcon icon="ep:view" />
        </ElButton>
      </ElTooltip>
      <ElTooltip content="保存" placement="bottom-start">
        <ElButton
          link
          type="primary"
          size="small"
          class="!text-lg"
          :class="{ 'text-foreground': ready && !importing }"
          :loading="saving"
          :disabled="!ready || importing"
          @click="save"
        >
          <IconifyIcon v-if="!saving" icon="ep:document-checked" />
        </ElButton>
      </ElTooltip>
      <ElTooltip content="查看设置" placement="bottom-start">
        <ElButton
          link
          type="primary"
          size="small"
          class="text-foreground !text-lg"
          @click="openViewConfig"
        >
          <IconifyIcon icon="ep:setting" />
        </ElButton>
      </ElTooltip>
      <ElTooltip
        content="导入xlsx：导入会替换整个工作簿，保存才写库"
        placement="bottom-start"
      >
        <ElButton
          link
          type="primary"
          size="small"
          class="!text-lg"
          :class="{ 'text-foreground': ready && !saving }"
          :loading="importing"
          :disabled="!ready || saving"
          @click="importRef?.open()"
        >
          <IconifyIcon v-if="!importing" icon="ep:upload" />
        </ElButton>
      </ElTooltip>
      <ElTooltip content="插入图表（先选中数据区域）" placement="bottom-start">
        <ElButton
          link
          type="primary"
          size="small"
          class="!text-lg"
          :class="{ 'text-foreground': ready }"
          :disabled="!ready"
          @click="insertChart"
        >
          <IconifyIcon icon="ep:histogram" />
        </ElButton>
      </ElTooltip>
      <ElTooltip content="数据集管理" placement="bottom-start">
        <ElButton
          link
          type="primary"
          size="small"
          class="text-foreground"
          @click="dataSetVisible = true"
        >
          <IconifyIcon class="!text-lg" icon="ep:coin" />
          <span class="ml-0.5 text-[13px]">数据集（{{ dataSet.length }}）</span>
        </ElButton>
      </ElTooltip>
      <span class="text-muted-foreground ml-3 max-w-[240px] truncate text-sm">
        {{ reportName }}
      </span>
      <span class="flex-auto"></span>
      <span v-if="runtimeVersion" class="text-muted-foreground mr-2 text-xs">
        工作台 {{ runtimeVersion }}
      </span>
      <ElButton
        link
        type="primary"
        size="small"
        class="!text-[13px]"
        :disabled="busy"
        @click="openClassic"
      >
        经典设计器
      </ElButton>
    </div>

    <ElResult
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 Excel 报表的设计权限（${AJ_PERMISSION.DOCUMENT.design}），请联系管理员`"
    />
    <!-- 工作台：左栏字段可拖进单元格（落点由工作台写入） -->
    <div v-else class="flex min-h-0 flex-auto" @dragover.prevent>
      <div class="relative min-w-0 flex-auto">
        <UniverSheetWorkbench
          ref="frameRef"
          @ready="onReady"
          @chart-click="selectChart"
          @blocked="onBlocked"
        >
          <template #error>
            <ElButton size="small" :disabled="busy" @click="openClassic">
              改用经典设计器
            </ElButton>
          </template>
        </UniverSheetWorkbench>
      </div>

      <!--
        图表设置：点击表格里的图表后显示在工作台右侧（与表格并排，不叠在上面，不设层级，不挡全局弹窗）；
        显示时收起工作台的属性面板，关闭后恢复（见 watch currentChart）
      -->
      <div
        v-if="currentChart"
        class="bg-background border-border box-border w-[320px] flex-none overflow-y-auto border-l p-4 text-sm"
      >
        <div class="mb-2 flex items-center justify-between">
          <span class="font-bold">图表设置</span>
          <ElButton
            link
            type="primary"
            size="small"
            @click="currentChart = null"
          >
            <IconifyIcon icon="ep:close" />
          </ElButton>
        </div>
        <ChartPanel
          :options="currentChart.chartOptions"
          @change="updateCurrentChart"
          @use-selection="useSelectionAsChartRange"
          @remove="removeCurrentChart"
        />
      </div>
    </div>

    <!-- 数据集管理：已加入的数据集（删除），可加入的数据集（勾选后确定） -->
    <ElDialog v-model="dataSetVisible" title="数据集管理" width="720px">
      <div class="mb-2 text-sm font-bold">已加入</div>
      <ElTable
        class="w-full"
        row-key="code"
        size="small"
        :data="dataSet"
        max-height="30vh"
        empty-text="还没有加入数据集"
      >
        <ElTableColumn label="数据集名称" :width="200">
          <template #default="{ row }">
            {{ row.name }}
            <ElTag v-if="row.unavailable" class="ml-1">已停用或不可选</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="数据集编码" prop="code" show-overflow-tooltip />
        <ElTableColumn label="字段" :width="80">
          <template #default="{ row }">
            {{ row.unavailable ? '-' : (row.sampleFields?.length ?? 0) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" :width="80">
          <template #default="{ row }">
            <ElPopconfirm
              :title="`确定删除${row.name}吗？`"
              @confirm="removeDataSet(row as BoundDataSet)"
            >
              <template #reference>
                <ElButton link type="danger" size="small">删除</ElButton>
              </template>
            </ElPopconfirm>
          </template>
        </ElTableColumn>
      </ElTable>
      <div class="mb-2 mt-4 text-sm font-bold">可加入</div>
      <ElTable
        ref="addableTableRef"
        class="w-full"
        row-key="code"
        size="small"
        :data="addableDataSets"
        max-height="36vh"
        @selection-change="onSelectionChange"
      >
        <ElTableColumn type="selection" :width="50" />
        <ElTableColumn label="数据集名称" prop="name" :width="140" />
        <ElTableColumn label="数据集描述" prop="description" :width="180" />
        <ElTableColumn label="数据集编码" prop="code" show-overflow-tooltip />
      </ElTable>
      <template #footer>
        <ElButton @click="dataSetVisible = false">关 闭</ElButton>
        <ElButton
          type="primary"
          :disabled="dataSetSelection.length === 0"
          @click="addSelectedDataSets"
        >
          加入所选
        </ElButton>
      </template>
    </ElDialog>

    <ViewConfigDialog
      v-if="viewConfigLoaded"
      v-model="viewConfigVisible"
      :config="viewConfig"
      :data-sets="dataSet.filter((item) => !item.unavailable)"
      :sheets="sheets"
      @confirm="(config: AjExcelViewConfig) => (viewConfig = config)"
    />

    <!-- 导入 xlsx：解析成功即整个工作簿重新挂载；浏览器处理用工作台入口自带的编解码 -->
    <XlsxImportForm
      ref="importRef"
      v-model:loading="importing"
      entry="sheets-workbench"
      :disabled="saving || !ready"
      :apply="applyImport"
    />
  </div>
</template>
