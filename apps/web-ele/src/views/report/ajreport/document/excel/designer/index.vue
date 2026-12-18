<!-- Excel 报表设计器 -->
<script lang="ts" setup>
import type {
  AjExcelViewConfig,
  UniverCellInfo,
} from '@vben/plugins/ajreport/runtime';

import type { BoundDataSet } from './designer-shared';

import type {
  AjDataSetCodeRespVO,
  AjDataSetRespVO,
} from '#/api/report/ajreport/data-set';
import type { AjDocumentDesignRespVO } from '#/api/report/ajreport/document';

import { defineAsyncComponent, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { useAccess } from '@vben/access';
import { IconifyIcon } from '@vben/icons';
import {
  AJ_PERMISSION,
  AJ_REPORT_TYPE,
  getReportPagePath,
} from '@vben/plugins/ajreport';
import {
  getViewConfig,
  listSheets,
  parseSnapshot,
  setViewConfig,
  AjUniverSheet as UniverSheet,
} from '@vben/plugins/ajreport/runtime';
import { openWindow } from '@vben/utils';

import {
  ElButton,
  ElCol,
  ElCollapse,
  ElCollapseItem,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElPopconfirm,
  ElRadio,
  ElRadioGroup,
  ElResult,
  ElRow,
  ElSwitch,
  ElTable,
  ElTableColumn,
  ElTabPane,
  ElTabs,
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
  fieldToken,
  findMergedLayoutCell,
  parseSetParam,
  shouldNotify,
} from './designer-shared';
import XlsxImportForm from './modules/xlsx-import-form.vue';
import { useExcelChart } from './use-excel-chart';

/**
 * Excel 报表设计器（移植自 AJ-Report excelreport/designer）。
 * 表格引擎是 Univer（上游跟进 AF.24，原为 Luckysheet），本页面只通过 AjUniverSheet 暴露的方法操作表格；
 * 报表内容是 Univer 工作簿快照，单元格的扩展属性在单元格 custom 里，查看设置在工作簿 custom 里。
 * 默认用通用资源包 sheets-workbench 入口的 yudao-univer 工作台（workbench-designer.vue）；地址带 designer=classic 时用本页面
 * （经典设计器，同一资源包的经典入口），两者保存的内容相同。
 * 预览、导出（xlsx、pdf、docx）都在查看器里由服务端按库里保存的内容展开数据集后生成；浏览器不取数、不展开数据集。
 * 导入 xlsx 见 xlsx-import-form.vue：服务端或浏览器处理（资源包开放时），解析成功即替换整个工作簿；导入与保存互斥。
 * Excel 报表保存时按报表编码新增或更新，带版本号做乐观锁，另带详情返回的 reportId（防报表删除后同编码重建被旧设计器覆盖，同 Word、PDF 报表）。
 */
defineOptions({ name: 'ReportAjExcelDesigner' });

const ViewConfigDialog = defineAsyncComponent(
  () => import('./modules/view-config-dialog.vue'),
);
const ChartPanel = defineAsyncComponent(
  () => import('./modules/chart-panel.vue'),
);
const WorkbenchDesigner = defineAsyncComponent(
  () => import('./modules/workbench-designer.vue'),
);

const route = useRoute();
const router = useRouter();
const { hasAccessByCodes } = useAccess();

/** 用哪个设计器（打开时决定，切换时整页重新打开）：地址带 designer=classic 时用经典设计器，否则用工作台 */
const designerMode: 'classic' | 'workbench' =
  route.query.designer === 'classic' ? 'classic' : 'workbench';

const hasDesignPermission = hasAccessByCodes([AJ_PERMISSION.DOCUMENT.design]);
const reportCode = route.query.reportCode as string | undefined;

const frameRef = ref<InstanceType<typeof UniverSheet>>();
const importRef = ref<InstanceType<typeof XlsxImportForm>>();
const ready = ref(false); // 表格已按详情（或导入）创建成功：之前不允许保存、导入，避免详情返回后覆盖导入或保存空工作簿
const saving = ref(false);
const importing = ref(false);
const reportName = ref(''); // 报表管理里的报表名称，显示在工具栏
const activeTab = ref('first'); // 右侧面板当前的页签：first 单元格、chart 图表
// 报表版本号：取自详情（还没有保存过内容时也有，可能是 0，0 是合法值），改基本信息和保存设计共用；保存必须带回做乐观锁，保存成功后更新为返回的新版本号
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
} = useExcelChart(() => frameRef.value, {
  onSelect: () => {
    activeTab.value = 'chart';
  },
  onUnselect: () => {
    activeTab.value = 'first';
  },
}); // 图表：当前选中的图表（点击表格里的图表选中）；没有选中时不显示图表页签

const dataSetOptions = ref<AjDataSetRespVO[]>([]); // 可选的数据集（仅开启的）
const dataSetVisible = ref(false); // 数据集选择弹窗
const dataSetSelection = ref<string[]>([]); // 弹窗里勾选的数据集编码
const dataSet = ref<BoundDataSet[]>([]); // 已加入的数据集，含字段与参数
let savedSetParam: Record<string, any> = {}; // 库里保存的查询参数：不可选的数据集保存时原样带回
const activeNames = ref<string[]>([]);
// 查看设置：打开时从工作簿快照的 custom 取出，保存时写回；没有设置时不写，同旧报表
const viewConfig = ref<AjExcelViewConfig>({});
const viewConfigVisible = ref(false);
const viewConfigLoaded = ref(false); // 首次打开时才渲染（加载）弹窗组件，之后关闭时保留
const sheets = ref<{ id: string; name: string }[]>([]); // 打开查看设置时表格里的工作表，展示分页选择用
let draggableFieldLabel: null | string = null; // 当前正在拖拽的字段占位符，如 #{数据集编码.字段}；拖拽结束后清空

const cellForm = reactive({
  coordinate: '',
  value: '',
  r: 0,
  c: 0,
  auto: false,
  autoIsShow: false,
  dynamic: false, // 是否动态单元格（含 #{ 占位符）
  merged: false, // 是否合并单元格（合并的动态单元格只支持纵向扩展、不分组）
  expand: 'v', // 扩展方向：v 纵向、h 横向
  group: false, // 是否分组
  hideIf: '', // 隐藏行条件
}); // 当前单元格的配置

/**
 * 导入 xlsx：按解析出的工作簿快照（服务端或浏览器处理，不落库）重建表格、替换当前内容；用户点保存才写库。
 * 查看设置、已加入的数据集保持不变。正在保存、表格未就绪时不替换；导入的工作簿挂载失败时恢复导入前的内容（含未保存的修改）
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
    // 当前没有可用的表格（如上次加载失败）：挂载失败时没有可恢复的内容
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

/** 返回：有上一页时后退，否则回到数据报表列表 */
function goBack() {
  if (window.history.length > 1) {
    router.back();
  } else {
    router.push('/report/aj/document');
  }
}

/** 加载已保存的设计：创建表格，再加入已引用且仍开启的数据集 */
async function design() {
  if (!reportCode) {
    ElMessage.error('缺少报表编码 reportCode');
    return;
  }
  // 按报表编码取详情（没有保存过内容时只有报表基本信息）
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
  // 还没有保存过内容时为空，表格新建一个空工作簿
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
  // 数据集都加载完再创建表格（同工作台）：ready 之后才能保存，避免未加载完的绑定、参数被保存覆盖
  await createSheet(snapshot);
}

/** 加入已登记但不可选的数据集：只有编码，不能拖入新字段；保存时连同保存的查询参数原样带回 */
function addUnavailableDataSet(code: string) {
  if (dataSet.value.some((item) => item.code === code)) {
    return;
  }
  dataSet.value.push({ code, name: code, type: '', unavailable: true });
  activeNames.value = [...activeNames.value, code];
}

/** 初始化表格（导入 xlsx 后同样）：重建时取消图表的选中；创建成功才就绪（ready），返回是否创建成功 */
async function createSheet(snapshot: null | Record<string, any>) {
  currentChart.value = null;
  activeTab.value = 'first';
  ready.value = false;
  try {
    await frameRef.value!.create(snapshot, { mode: 'edit' });
    ready.value = true;
    return true;
  } catch (error) {
    // 加载失败时 AjUniverSheet 已在组件内给出提示
    console.error(error);
    return false;
  }
}

/** 选区变化：右侧显示当前单元格的值与扩展属性（在单元格的 custom 里） */
function handleSelection(cell: UniverCellInfo) {
  const text = String(cell.value ?? '');
  cellForm.coordinate = `${cell.row},${cell.column}`;
  cellForm.r = cell.row;
  cellForm.c = cell.column;
  cellForm.value = cell.formula || text;
  cellForm.autoIsShow = true;
  // 静态数据（不含 #{ 占位符）的单元格才可自动扩展
  cellForm.auto = !text.includes('#{') && String(cell.custom.auto) === '1';
  // 动态单元格的扩展方式
  cellForm.dynamic = text.includes('#{');
  cellForm.merged = cell.merged;
  cellForm.expand = cell.custom.expand === 'h' ? 'h' : 'v';
  cellForm.group = String(cell.custom.group) === '1';
  cellForm.hideIf = cell.custom.hideIf ?? '';
  if (activeTab.value !== 'chart') {
    activeTab.value = 'first';
  }
}

/** 字段拖放到单元格上：写入占位符 */
function handleDrop(cell: { column: number; row: number }) {
  if (!draggableFieldLabel) {
    return;
  }
  frameRef.value?.setCellValue(cell.row, cell.column, draggableFieldLabel);
}

/** 开始拖拽字段：记下要写进单元格的占位符 */
function onDragStart(setCode: string, field: string, evt: DragEvent) {
  draggableFieldLabel = fieldToken(setCode, field);
  // 只放自定义类型：不让表格自己再按文字粘贴一次
  evt.dataTransfer?.setData('application/x-aj-field', draggableFieldLabel);
  if (evt.dataTransfer) {
    evt.dataTransfer.effectAllowed = 'copy';
  }
}

/** 结束拖拽：drop 先于 dragend，此时落点已处理完 */
function onDragEnd() {
  draggableFieldLabel = null;
}

/** 加载可选的数据集 */
async function loadDataSetOptions() {
  try {
    dataSetOptions.value = (await getSimpleDataSetList()) || [];
  } catch {
    dataSetOptions.value = [];
  }
}

/** 保存：提交工作簿快照，连同数据集编码、参数默认值、报表编号和版本号；表格未就绪、导入进行中（解析、挂载）不保存，同按钮 */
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
    // 先提交正在编辑的单元格（同在单元格里按回车）：点保存时输入框还开着的话，不提交取到的是修改前的值
    await frameRef.value!.endEditing();
    // 图表里的单元格数据按表格当前的内容刷新后再取快照
    syncChartData();
    const snapshot = frameRef.value!.getSnapshot();
    // 合并的动态单元格后端只支持纵向扩展、不分组：先合并后设置、或设置后再合并的，不允许保存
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
    // 版本号或报表编号不一致（别人已保存，或报表已删除重建）时后端返回冲突提示，不覆盖；需刷新后再改
    excelVersion = await designDocument({
      reportId,
      reportCode,
      setCodes: dataSet.value.map((item) => item.code),
      setParam: JSON.stringify(setParams),
      content: JSON.stringify(snapshot),
      version: excelVersion,
    });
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

/** 数据集弹窗表格的勾选变化 */
function onSelectionChange(rows: AjDataSetRespVO[]) {
  dataSetSelection.value = rows.map((row) => row.code);
}

/** 加入弹窗里勾选的数据集 */
async function addSelectedDataSets() {
  dataSetVisible.value = false;
  for (const code of dataSetSelection.value) {
    await addDataSet(code);
  }
}

/**
 * 按数据集编码取字段与参数并加入（get-by-code 只披露设计器需要的最少字段）；已加入的不重复加
 *
 * @return 是否已加入（含之前已加入）；取不到数据集时为 false
 */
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
  activeNames.value = [...activeNames.value, data.code];
  return true;
}

/** 移除已加入的数据集 */
function removeDataSet(target: BoundDataSet) {
  dataSet.value = dataSet.value.filter((item) => item.code !== target.code);
}

/** 打开查看设置：按表格当前的工作表（含导入、新增、改名后未保存的）填充展示分页的工作表选项 */
function openViewConfig() {
  try {
    sheets.value = listSheets(frameRef.value?.getSnapshot());
  } catch {
    // 表格未就绪：工作表选项为空，展示分页默认第一个可见的工作表
    sheets.value = [];
  }
  viewConfigLoaded.value = true;
  viewConfigVisible.value = true;
}

/** 切换当前单元格的自动扩展 */
function handleAutoChange(auto: unknown) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, {
    auto: auto ? '1' : '0',
  });
}

/** 切换当前动态单元格的扩展方向 */
function handleExpandChange(expand: unknown) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, {
    expand: expand === 'h' ? 'h' : 'v',
  });
}

/** 切换当前动态单元格的分组 */
function handleGroupChange(group: unknown) {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, {
    group: group ? '1' : '0',
  });
}

/** 修改当前动态单元格的隐藏行条件（失焦、回车时提交，同原输入框的 change）；清空时去掉该属性 */
function handleHideIfChange() {
  frameRef.value?.setCellCustom(cellForm.r, cellForm.c, {
    hideIf: cellForm.hideIf.trim(),
  });
}

/** 隐藏行条件被清空（点清除按钮或删光文字）时立即提交 */
function handleHideIfInput() {
  if (!cellForm.hideIf) {
    handleHideIfChange();
  }
}

/** 初始化 */
onMounted(async () => {
  if (!hasDesignPermission) {
    return;
  }
  // 工作台由 workbench-designer 自己加载
  if (designerMode === 'workbench') {
    return;
  }
  await loadDataSetOptions();
  await design();
});
</script>

<template>
  <WorkbenchDesigner v-if="designerMode === 'workbench'" />
  <div
    v-else
    class="bg-background border-border box-border flex h-screen w-full overflow-hidden border"
  >
    <ElResult
      v-if="!hasDesignPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有 Excel 报表的设计权限（${AJ_PERMISSION.DOCUMENT.design}），请联系管理员`"
    />
    <template v-else>
      <!-- 左侧：数据集及字段，字段可拖进单元格 -->
      <div
        class="border-border box-border w-[230px] flex-none overflow-y-auto border-r p-5 text-sm"
      >
        <div class="leading-[30px]">
          数据集管理
          <ElButton
            class="ml-5 align-middle !text-base"
            link
            type="primary"
            size="small"
            @click="dataSetVisible = true"
          >
            <IconifyIcon icon="ep:circle-plus" />
          </ElButton>
        </div>
        <ElCollapse v-model="activeNames">
          <ElCollapseItem
            v-for="item in dataSet"
            :key="item.code"
            :name="item.code"
          >
            <template #title>
              <span class="min-w-0 flex-auto truncate">
                {{
                  item.unavailable
                    ? `${item.name}（已停用或不可选）`
                    : item.name
                }}
              </span>
              <span class="ml-1" @click.stop>
                <ElPopconfirm
                  :title="`确定删除${item.name}吗？`"
                  @confirm="removeDataSet(item)"
                >
                  <template #reference>
                    <ElButton link size="small" class="text-foreground">
                      <IconifyIcon icon="ep:close" />
                    </ElButton>
                  </template>
                </ElPopconfirm>
              </span>
            </template>
            <div
              v-if="item.unavailable"
              class="text-muted-foreground ml-2.5 text-xs leading-5"
            >
              保存时保留该绑定，不能拖入新字段；不再需要时删除
            </div>
            <div v-else class="ml-2.5">
              <div
                v-for="field in item.sampleFields"
                :key="field"
                class="relative m-0 block w-full cursor-pointer leading-[30px]"
                draggable="true"
                :title="`拖入单元格 ${fieldToken(item.code, field)}`"
                @dragstart="onDragStart(item.code, field, $event)"
                @dragend="onDragEnd"
              >
                <div class="hover:bg-accent px-2.5">
                  <span>{{ field }}</span>
                </div>
              </div>
            </div>
          </ElCollapseItem>
        </ElCollapse>
      </div>

      <!-- 中间：工具栏与表格 -->
      <div class="relative min-w-0 flex-auto">
        <div class="absolute left-[3px] top-[5px] z-[100] flex items-center">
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
            content="插入图表（先选中数据区域）"
            placement="bottom-start"
          >
            <ElButton
              link
              type="primary"
              size="small"
              class="text-foreground !text-lg"
              @click="insertChart"
            >
              <IconifyIcon icon="ep:histogram" />
            </ElButton>
          </ElTooltip>
          <!-- 报表管理里的报表名称（只读）：名称在报表管理里修改 -->
          <span
            class="text-muted-foreground ml-3 max-w-[240px] truncate text-sm"
          >
            {{ reportName }}
          </span>
        </div>
        <!-- 字段从左侧拖到单元格上：落点由表格给出（drop 事件） -->
        <div class="absolute inset-x-0 bottom-0 top-[45px]" @dragover.prevent>
          <UniverSheet
            ref="frameRef"
            @selection="handleSelection"
            @drop="handleDrop"
            @chart-click="selectChart"
          />
        </div>
      </div>

      <!-- 右侧：当前单元格配置 -->
      <div
        class="border-border box-border w-[230px] flex-none overflow-y-auto border-l p-5 text-sm"
      >
        <ElTabs v-model="activeTab">
          <ElTabPane name="first" label="基础配置">
            <ElForm :model="cellForm" label-width="70px" label-position="left">
              <ElFormItem label="坐标">
                <ElInput v-model="cellForm.coordinate" />
              </ElFormItem>
              <ElFormItem label="值">
                <ElInput v-model="cellForm.value" />
              </ElFormItem>
              <ElFormItem v-if="cellForm.autoIsShow" label="自动扩展">
                <ElRow class="w-full">
                  <ElCol :span="12">
                    <ElSwitch
                      v-model="cellForm.auto"
                      @change="handleAutoChange"
                    />
                  </ElCol>
                  <ElCol :span="12">
                    <ElTooltip
                      content="只针对静态数据的单元格，具体参考文档"
                      placement="top"
                    >
                      <IconifyIcon icon="ep:question-filled" />
                    </ElTooltip>
                  </ElCol>
                </ElRow>
              </ElFormItem>
              <!-- 动态单元格的扩展方式（上游跟进 UP-F05）：横向扩展、分组（交叉表）、条件隐藏行 -->
              <template v-if="cellForm.dynamic">
                <ElFormItem label="扩展方向">
                  <ElRadioGroup
                    v-model="cellForm.expand"
                    @change="(value: any) => handleExpandChange(value)"
                  >
                    <ElRadio value="v">纵向</ElRadio>
                    <!-- 合并的动态单元格后端只支持纵向扩展、不分组，不允许选 -->
                    <ElRadio
                      value="h"
                      :disabled="cellForm.merged && cellForm.expand !== 'h'"
                    >
                      横向
                    </ElRadio>
                  </ElRadioGroup>
                </ElFormItem>
                <ElFormItem label="分组">
                  <ElRow class="w-full">
                    <ElCol :span="12">
                      <ElSwitch
                        v-model="cellForm.group"
                        :disabled="cellForm.merged && !cellForm.group"
                        @change="handleGroupChange"
                      />
                    </ElCol>
                    <ElCol :span="12">
                      <ElTooltip
                        content="相同的值只出一格；同一行左侧有纵向分组、或同一列上方有横向分组的单元格按分组汇总（数值求和），两者都有即交叉表"
                        placement="top"
                      >
                        <IconifyIcon icon="ep:question-filled" />
                      </ElTooltip>
                    </ElCol>
                  </ElRow>
                </ElFormItem>
                <ElFormItem v-if="cellForm.merged" label=" ">
                  <span class="text-muted-foreground text-xs">
                    合并的单元格只支持纵向扩展、不分组
                  </span>
                </ElFormItem>
                <ElFormItem v-if="cellForm.expand !== 'h'" label="隐藏行">
                  <ElInput
                    v-model="cellForm.hideIf"
                    placeholder="如 <0、=0、空"
                    clearable
                    @blur="handleHideIfChange"
                    @keyup.enter="handleHideIfChange"
                    @input="handleHideIfInput"
                  />
                </ElFormItem>
              </template>
            </ElForm>
          </ElTabPane>
          <!-- 图表设置：点击表格里的图表后显示 -->
          <ElTabPane v-if="currentChart" name="chart" label="图表">
            <ChartPanel
              :options="currentChart.chartOptions"
              @change="updateCurrentChart"
              @use-selection="useSelectionAsChartRange"
              @remove="removeCurrentChart"
            />
          </ElTabPane>
        </ElTabs>
      </div>

      <ElDialog v-model="dataSetVisible" title="数据集管理" width="640px">
        <ElTable
          class="w-full"
          row-key="code"
          size="small"
          :data="dataSetOptions"
          max-height="60vh"
          @selection-change="onSelectionChange"
        >
          <ElTableColumn type="selection" :width="50" />
          <ElTableColumn label="数据集名称" prop="name" :width="140" />
          <ElTableColumn label="数据集描述" prop="description" :width="180" />
          <ElTableColumn label="数据集编码" prop="code" show-overflow-tooltip />
        </ElTable>
        <template #footer>
          <ElButton @click="dataSetVisible = false">取 消</ElButton>
          <ElButton type="primary" @click="addSelectedDataSets">确定</ElButton>
        </template>
      </ElDialog>

      <!-- 查看设置（上游跟进 UP-F01、UP-F03、UP-F04）：首次打开时才加载组件，确定后随“保存”写入报表 -->
      <ViewConfigDialog
        v-if="viewConfigLoaded"
        v-model="viewConfigVisible"
        :config="viewConfig"
        :data-sets="dataSet.filter((item) => !item.unavailable)"
        :sheets="sheets"
        @confirm="(config: AjExcelViewConfig) => (viewConfig = config)"
      />

      <!-- 导入 xlsx：解析成功即替换工作簿；导入与保存互斥 -->
      <XlsxImportForm
        ref="importRef"
        v-model:loading="importing"
        entry="sheets"
        :disabled="saving || !ready"
        :apply="applyImport"
      />
    </template>
  </div>
</template>
