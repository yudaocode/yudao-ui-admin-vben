<script lang="ts" setup>
import type {
  AjExcelParamConfig,
  AjExcelViewConfig,
} from '@vben/plugins/ajreport/runtime';

import type { AjDataSetCodeRespVO } from '#/api/report/ajreport/data-set';
import type { DictTypeSimpleRespVO } from '#/api/system/dict/type';

import { computed, ref, watch } from 'vue';

import {
  AJ_EXCEL_PAGE_ORIENTATION,
  AJ_EXCEL_PAGE_SIZES,
  AJ_EXCEL_PARAM_TYPE,
} from '@vben/plugins/ajreport';

import {
  Checkbox,
  Form,
  FormItem,
  Input,
  InputNumber,
  Modal,
  Radio,
  RadioGroup,
  Select,
  SelectOption,
  Table,
  Textarea,
} from 'ant-design-vue';

import { getSimpleDictTypeList } from '#/api/system/dict/type';
import { buildStatusOptions } from '#/utils/format';

/**
 * Excel 报表的查看设置（上游跟进 UP-F01、UP-F03、UP-F04）：查询参数的中文标签、控件类型、字典或固定选项、默认值，
 * 导出与打印的 A4 纸张方向，查看器隐藏行号列标、空白区域。确定后只改设计器里的设置，随“保存”写入报表。
 */
defineOptions({ name: 'ReportAjExcelViewConfigDialog' });

const props = withDefaults(
  defineProps<{
    config: AjExcelViewConfig; // 当前查看设置
    dataSets: AjDataSetCodeRespVO[]; // 可编辑参数的数据集（不含不可选的）
    sheets?: { hidden?: boolean; id: string; name: string }[]; // 工作簿里的工作表，展示分页选择用（隐藏的不列出）
  }>(),
  { sheets: () => [] },
);

const emit = defineEmits<{
  confirm: [config: AjExcelViewConfig];
}>();

const open = defineModel<boolean>({ default: false });

/** 表格的一行：一个数据集参数的设置 */
interface ParamRow {
  defaultValue: string;
  dictType: string;
  label: string;
  multiple: boolean;
  name: string;
  optionsText: string;
  sampleValue: string;
  setCode: string;
  type: string;
}

const COLUMNS = [
  {
    title: '数据集',
    dataIndex: 'setCode',
    key: 'setCode',
    width: 120,
    ellipsis: true,
  },
  { title: '参数', dataIndex: 'name', key: 'name', width: 100, ellipsis: true },
  { title: '显示名称', key: 'label', width: 130 },
  { title: '控件', key: 'type', width: 130 },
  { title: '下拉选项', key: 'options', width: 260 },
  { title: '默认值', key: 'defaultValue', width: 140 },
];

const pageOrientation = ref(''); // 空串为不设置
const hideHeaders = ref(false);
const hideBlank = ref(false);
const paginationEnabled = ref(false);
const paginationSheetId = ref<string | undefined>(undefined); // 为空时是第一个可见的工作表
const paginationHeaderRows = ref<number | undefined>(1);
const paginationPageSize = ref<number>(AJ_EXCEL_PAGE_SIZES[0] ?? 50);
const rows = ref<ParamRow[]>([]);
const dictTypes = ref<DictTypeSimpleRespVO[]>([]);

const dictTypeOptions = computed(() =>
  buildStatusOptions(dictTypes.value).map((dictType) => ({
    label: `${dictType.name}（${dictType.type}）`,
    value: dictType.type,
    disabled: dictType.disabled,
  })),
);

/** 表格行键：参数名在不同数据集间可能重名 */
function getRowKey(row: ParamRow) {
  return `${row.setCode}.${row.name}`;
}

/**
 * 展示分页可选的工作表：去掉已隐藏的。查看器只分页可见的工作表，选了隐藏的会落到第一个可见的工作表上，
 * 见运行时 sheet-pagination 的 resolvePagedSheetId
 */
const visibleSheets = computed(() =>
  props.sheets.filter((sheet) => !sheet.hidden),
);

/** 打开时按当前设置与数据集参数重建表单；显示名称没有设置时用参数描述 */
function reset() {
  const config = props.config;
  pageOrientation.value = config.pageOrientation ?? '';
  hideHeaders.value = !!config.hideHeaders;
  hideBlank.value = !!config.hideBlank;
  paginationEnabled.value = !!config.pagination?.enabled;
  // 选过的工作表已被删除或隐藏时回到「第一个可见的工作表」，同查看器的实际分页；拿不到工作表列表时原样保留
  const sheetId = config.pagination?.sheetId;
  paginationSheetId.value =
    sheetId &&
    (props.sheets.length === 0 ||
      visibleSheets.value.some((sheet) => sheet.id === sheetId))
      ? sheetId
      : undefined;
  paginationHeaderRows.value = config.pagination?.headerRows ?? 1;
  paginationPageSize.value =
    config.pagination?.pageSize ?? AJ_EXCEL_PAGE_SIZES[0] ?? 50;
  rows.value = props.dataSets.flatMap((dataSet) =>
    (dataSet.dataSetParams ?? []).map((param) => {
      const item: AjExcelParamConfig =
        config.params?.[dataSet.code]?.[param.name] ?? {};
      return {
        setCode: dataSet.code,
        name: param.name,
        sampleValue: param.sampleValue == null ? '' : String(param.sampleValue),
        label: item.label ?? param.description ?? '',
        type: item.type ?? AJ_EXCEL_PARAM_TYPE.TEXT,
        multiple: !!item.multiple,
        dictType: item.dictType ?? '',
        optionsText: (item.options ?? [])
          .map((option) => `${option.value}=${option.label}`)
          .join('\n'),
        defaultValue: item.defaultValue ?? '',
      };
    }),
  );
  if (dictTypes.value.length === 0) {
    // 字典类型只用于选择；读不到时仍可用固定选项
    getSimpleDictTypeList()
      .then((list) => (dictTypes.value = list ?? []))
      .catch(() => {});
  }
}

/** 每次打开都按当前设置重建表单。组件按需加载，首次挂载时已是打开状态，所以立即执行 */
watch(
  open,
  (visible) => {
    if (visible) {
      reset();
    }
  },
  { immediate: true },
);

/** 固定选项文本转成选项：每行「值=显示名」，没有等号时显示名同值 */
function parseOptions(text: string) {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const index = line.indexOf('=');
      const value = index === -1 ? line : line.slice(0, index).trim();
      return {
        value,
        label: index === -1 ? line : line.slice(index + 1).trim() || value,
      };
    });
}

/** 确定：只写入与默认不同的字段；不可选数据集的参数设置原样保留 */
function confirm() {
  const params: Record<string, Record<string, AjExcelParamConfig>> = {};
  const editableCodes = new Set(props.dataSets.map((dataSet) => dataSet.code));
  for (const [setCode, group] of Object.entries(props.config.params ?? {})) {
    if (!editableCodes.has(setCode)) {
      params[setCode] = group;
    }
  }
  for (const row of rows.value) {
    const item: AjExcelParamConfig = {};
    if (row.label.trim()) {
      item.label = row.label.trim();
    }
    if (row.type !== AJ_EXCEL_PARAM_TYPE.TEXT) {
      item.type = row.type;
    }
    if (row.type === AJ_EXCEL_PARAM_TYPE.SELECT) {
      if (row.multiple) {
        item.multiple = true;
      }
      if (row.dictType) {
        item.dictType = row.dictType;
      } else {
        item.options = parseOptions(row.optionsText);
      }
    }
    if (row.defaultValue.trim()) {
      item.defaultValue = row.defaultValue.trim();
    }
    if (Object.keys(item).length > 0) {
      (params[row.setCode] ??= {})[row.name] = item;
    }
  }
  const config: AjExcelViewConfig = {};
  if (Object.keys(params).length > 0) {
    config.params = params;
  }
  if (pageOrientation.value) {
    config.pageOrientation = pageOrientation.value;
  }
  if (hideHeaders.value) {
    config.hideHeaders = true;
  }
  if (hideBlank.value) {
    config.hideBlank = true;
  }
  if (paginationEnabled.value) {
    config.pagination = {
      enabled: true,
      headerRows: paginationHeaderRows.value ?? 0,
      pageSize: paginationPageSize.value,
    };
    if (paginationSheetId.value) {
      config.pagination.sheetId = paginationSheetId.value;
    }
  }
  emit('confirm', config);
  open.value = false;
}
</script>

<template>
  <Modal
    v-model:open="open"
    title="查看设置"
    width="980px"
    cancel-text="取 消"
    ok-text="确 定"
    @ok="confirm"
  >
    <Form :colon="false" :label-col="{ style: { width: '110px' } }">
      <FormItem label="纸张方向">
        <RadioGroup v-model:value="pageOrientation">
          <Radio value="">不设置</Radio>
          <Radio :value="AJ_EXCEL_PAGE_ORIENTATION.PORTRAIT">A4 纵向</Radio>
          <Radio :value="AJ_EXCEL_PAGE_ORIENTATION.LANDSCAPE">A4 横向</Radio>
        </RadioGroup>
        <div class="text-muted-foreground w-full text-xs">
          用于导出 Excel 的页面设置、导出 PDF
          与打印；选择后宽度缩放为一页，超出的行分页
        </div>
      </FormItem>
      <FormItem label="查看器">
        <Checkbox v-model:checked="hideHeaders">隐藏行号、列标</Checkbox>
        <Checkbox v-model:checked="hideBlank">隐藏内容以外的空白行列</Checkbox>
      </FormItem>
      <!-- 展示分页（上游跟进 AF.23）：查看器把一个工作表按行切页显示，表头行每页重复；导出、打印仍是完整工作簿 -->
      <FormItem label="展示分页">
        <Checkbox v-model:checked="paginationEnabled">查看器分页显示</Checkbox>
        <template v-if="paginationEnabled">
          <span class="ml-4 mr-2">工作表</span>
          <Select
            v-model:value="paginationSheetId"
            class="!w-[160px]"
            placeholder="第一个可见的工作表"
            allow-clear
          >
            <SelectOption
              v-for="sheet in visibleSheets"
              :key="sheet.id"
              :value="sheet.id"
            >
              {{ sheet.name }}
            </SelectOption>
          </Select>
          <span class="ml-4 mr-2">表头行数</span>
          <InputNumber
            v-model:value="paginationHeaderRows"
            class="!w-[100px]"
            :min="0"
            :max="100"
          />
          <span class="ml-4 mr-2">每页行数</span>
          <Select v-model:value="paginationPageSize" class="!w-[100px]">
            <SelectOption
              v-for="size in AJ_EXCEL_PAGE_SIZES"
              :key="size"
              :value="size"
            >
              {{ size }}
            </SelectOption>
          </Select>
        </template>
        <div class="text-muted-foreground w-full text-xs">
          只影响查看器：表头行（从第 1
          行起）每页重复显示，其后的行按行数切页，最后一页含表尾；
          其他工作表不分页、仍可切换查看；导出、打印仍是完整工作簿
        </div>
      </FormItem>
    </Form>
    <Table
      :row-key="getRowKey"
      size="small"
      :columns="COLUMNS"
      :data-source="rows"
      :pagination="false"
      :scroll="{ y: '40vh' }"
      :locale="{ emptyText: '已加入的数据集没有查询参数' }"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'label'">
          <Input v-model:value="record.label" :placeholder="record.name" />
        </template>
        <template v-else-if="column.key === 'type'">
          <Select v-model:value="record.type" class="w-full">
            <SelectOption :value="AJ_EXCEL_PARAM_TYPE.TEXT">文本</SelectOption>
            <SelectOption :value="AJ_EXCEL_PARAM_TYPE.NUMBER">
              数字
            </SelectOption>
            <SelectOption :value="AJ_EXCEL_PARAM_TYPE.DATE">日期</SelectOption>
            <SelectOption :value="AJ_EXCEL_PARAM_TYPE.DATETIME">
              日期时间
            </SelectOption>
            <SelectOption :value="AJ_EXCEL_PARAM_TYPE.SELECT">
              下拉
            </SelectOption>
          </Select>
        </template>
        <template v-else-if="column.key === 'options'">
          <template v-if="record.type === AJ_EXCEL_PARAM_TYPE.SELECT">
            <Checkbox v-model:checked="record.multiple">多选</Checkbox>
            <Select
              v-model:value="record.dictType"
              class="w-full"
              placeholder="字典类型（不选则用固定选项）"
              allow-clear
              show-search
              option-filter-prop="label"
              :options="dictTypeOptions"
            />
            <Textarea
              v-if="!record.dictType"
              v-model:value="record.optionsText"
              class="mt-1"
              :rows="2"
              placeholder="固定选项，每行一个：值=显示名"
            />
          </template>
        </template>
        <template v-else-if="column.key === 'defaultValue'">
          <Input
            v-model:value="record.defaultValue"
            :placeholder="record.sampleValue"
          />
        </template>
      </template>
    </Table>
    <div class="text-muted-foreground mt-2 text-xs">
      默认值不填时用数据集参数的示例值；多选的默认值用英文逗号分隔。确定后点击工具栏的“保存”生效
    </div>
  </Modal>
</template>
