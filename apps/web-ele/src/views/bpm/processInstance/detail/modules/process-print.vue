<script setup lang="ts">
import type { BpmProcessPrintDataRespVO } from '#/api/bpm/process-instance';
import type { AreaNodeRespVO } from '#/api/system/area';

import { computed, ref, shallowRef } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { BpmFieldPermissionType, DICT_TYPE } from '@vben/constants';
import { getDictLabel, getDictOptions } from '@vben/hooks';
import { useUserStore } from '@vben/stores';
import { formatDate } from '@vben/utils';

import { ElButton } from 'element-plus';
// @ts-expect-error - 安装 vue3-print-nb 局部指令 v-print
import vPrint from 'vue3-print-nb';

import { getProcessInstancePrintData } from '#/api/bpm/process-instance';
import { getAreaTree } from '#/api/system/area';
import { getSimpleDeptList } from '#/api/system/dept';
import { getSimpleUserList } from '#/api/system/user';
import {
  collectFieldRules,
  decodeFields,
  getApiSelectOptions,
  isSubForm,
  parseSubFormFields,
} from '#/components/form-create';
import { registerComponent } from '#/utils';
import {
  getSubFieldPermission,
  getSubFieldPermissionField,
} from '#/views/bpm/components/simple-process-design/helpers';

/** 打印的表单字段 */
interface FormFieldItem {
  html: string;
  id: string;
  name: string;
}

/** 表单字段的选项 */
interface FormFieldOption {
  label?: string;
  value?: unknown;
}

/** 表单字段规则 */
type FormFieldRule = Record<string, unknown> & {
  field?: string;
  options?: FormFieldOption[];
  props?: Record<string, unknown>;
  title?: string;
  type?: string;
};

/** 可打印的对象值 */
type PrintableRecord = Record<string, unknown>;

/** 打印时查找名称用的映射 */
interface PrintLookupMaps {
  apiSelectOptionsMap: Map<string, FormFieldOption[]>;
  areaMap: Map<string, string>;
  deptMap: Map<string, string>;
  userMap: Map<string, string>;
}

const userStore = useUserStore();

const printData = ref<BpmProcessPrintDataRespVO>();
const userName = computed(() => userStore.userInfo?.nickname ?? '');
const printTime = ref(formatDate(new Date(), 'YYYY-MM-DD HH:mm'));
const formFields = ref<FormFieldItem[]>([]);
const printDataMap = ref<Record<string, string>>({});
/** 表单字段权限，沿用审批详情的计算结果 */
const fieldsPermission = ref<Record<string, string>>();
const BusinessFormComponent = shallowRef<any>();

/** 打印配置 */
const printObj = ref({
  id: 'printDivTag',
  popTitle: '&nbsp;',
  extraCss: '/print.css',
  extraHead: '',
  zIndex: 20_003,
});

const [Modal, modalApi] = useVbenModal({
  closable: true,
  footer: false,
  title: '打印流程',
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }

    modalApi.lock();
    try {
      const { processInstanceId, fieldsPermission: formFieldsPermission } =
        modalApi.getData() as {
          fieldsPermission?: Record<string, string>;
          processInstanceId: string;
        };
      fieldsPermission.value = formFieldsPermission;
      if (processInstanceId) {
        await fetchPrintData(processInstanceId);
      }
    } finally {
      modalApi.unlock();
    }
  },
});

/** 加载打印数据 */
async function fetchPrintData(id: string) {
  printData.value = await getProcessInstancePrintData(id);
  printTime.value = formatDate(new Date(), 'YYYY-MM-DD HH:mm');
  initPrintDataMap();
  await parseFormFields();
  initBusinessFormComponent();
}

/** 初始化业务表单组件 */
function initBusinessFormComponent() {
  const businessFormPath =
    printData.value?.processInstance.processDefinition?.formCustomViewPath ||
    '';
  BusinessFormComponent.value = businessFormPath
    ? registerComponent(businessFormPath)
    : undefined;
}

/** 解析表单字段 */
async function parseFormFields() {
  if (!printData.value) return;

  const formFieldsObj = decodeFields(
    printData.value.processInstance.processDefinition?.formFields || [],
  ) as unknown as FormFieldRule[];
  // 布局组件（栅格、卡片等）中的字段，同样需要打印
  const fieldRules = collectFieldRules(formFieldsObj) as FormFieldRule[];
  const processVariables = printData.value.processInstance.formVariables ?? {};
  // 子表单的子字段，也需要加载用户、部门、地区等名称
  const lookupMaps = await loadPrintLookupMaps(
    fieldRules.flatMap((item) =>
      isSubForm(item)
        ? [item, ...parseSubFormFields(item).map((field) => field.rule)]
        : [item],
    ),
  );
  const res: FormFieldItem[] = [];

  for (const item of fieldRules) {
    const fieldKey = String(item.field ?? '');
    // 隐藏的字段不打印；子表单的子字段都隐藏时，与审批页一致，整个子表单不打印
    if (
      fieldsPermission.value?.[fieldKey] === BpmFieldPermissionType.NONE ||
      isSubFormFieldsHidden(item)
    ) {
      printDataMap.value[fieldKey] = '';
      continue;
    }
    const id = fieldKey;
    const name = String(item.title ?? fieldKey);
    const variable = processVariables[fieldKey];
    const html = isSubForm(item)
      ? formatSubFormField(item, variable, lookupMaps)
      : formatPrintField(item, variable, lookupMaps);

    printDataMap.value[fieldKey] = html;
    res.push({ id, name, html });
  }

  formFields.value = res;
}

/** 读取字段规则的属性，规则上没有时读 props */
function getRuleProp(rule: FormFieldRule, key: string) {
  return rule?.[key] ?? rule?.props?.[key];
}

/** 是否为可打印的对象值 */
function isPrintableRecord(value: unknown): value is PrintableRecord {
  return typeof value === 'object' && value !== null;
}

/** 读取对象值的属性 */
function getRecordValue(record: PrintableRecord, key: string) {
  return record[key];
}

/** 是否为非空字符串 */
function isNotEmptyString(value: string) {
  return value.length > 0;
}

/** 是否为空值：undefined、null 或空字符串 */
function isEmptyValue(value: unknown) {
  return value === undefined || value === null || value === '';
}

/** 把字段值转成数组，空值转成空数组 */
function toValueArray(value: unknown) {
  if (Array.isArray(value)) {
    return value;
  }
  if (isEmptyValue(value)) {
    return [];
  }
  return [value];
}

/** 格式化日期，无法解析时打印转义后的原值 */
function tryFormatDate(value: unknown) {
  if (isEmptyValue(value)) {
    return '';
  }
  const formatted = formatDate(value as Date | number | string);
  return formatted === 'Invalid Date' ? escapeHtml(value) : formatted;
}

/** 格式化日期或日期范围 */
function formatDateValue(value: unknown) {
  if (Array.isArray(value)) {
    return value.map((item) => tryFormatDate(item)).join(' ~ ');
  }
  return tryFormatDate(value);
}

/** 转义 HTML 特殊字符 */
function escapeHtml(value: unknown) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** 把普通值格式化成打印文本 */
function formatPrimitiveValue(value: unknown): string {
  if (isEmptyValue(value)) {
    return '';
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => formatPrimitiveValue(item))
      .filter((s) => isNotEmptyString(s))
      .join(', ');
  }
  if (typeof value === 'boolean') {
    return value ? '是' : '否';
  }
  if (isPrintableRecord(value)) {
    const record = value;
    const displayValue =
      getRecordValue(record, 'label') ??
      getRecordValue(record, 'name') ??
      getRecordValue(record, 'url') ??
      getRecordValue(record, 'value') ??
      JSON.stringify(value);
    return escapeHtml(displayValue);
  }
  return escapeHtml(value);
}

/** 生成图片的 HTML */
function createImageHtml(url: string) {
  const imgEl = document.createElement('img');
  imgEl.setAttribute('src', url);
  imgEl.setAttribute('style', 'max-width: 600px; max-height: 300px;');
  return imgEl.outerHTML;
}

/** 生成图片列表的 HTML */
function renderImageListHtml(value: unknown) {
  return toValueArray(value)
    .map((item) => {
      let url: string | undefined;
      if (typeof item === 'string') {
        url = item;
      } else if (isPrintableRecord(item)) {
        const recordUrl = getRecordValue(item, 'url');
        url = recordUrl ? String(recordUrl) : undefined;
      }
      return url ? createImageHtml(String(url)) : '';
    })
    .filter((s) => isNotEmptyString(s))
    .join('<br/>');
}

/** 生成文件链接的 HTML */
function createFileLinkHtml(file: unknown) {
  const record = isPrintableRecord(file) ? file : undefined;
  const recordUrl = record ? getRecordValue(record, 'url') : undefined;
  const url = typeof file === 'string' ? file : String(recordUrl ?? '');
  if (!url) {
    return '';
  }
  const linkEl = document.createElement('a');
  linkEl.setAttribute('href', String(url));
  linkEl.setAttribute('target', '_blank');
  linkEl.setAttribute('rel', 'noopener noreferrer');
  const fallbackName =
    String(url).slice(Math.max(0, String(url).lastIndexOf('/') + 1)) ||
    String(url);
  const recordName = record ? getRecordValue(record, 'name') : undefined;
  linkEl.textContent = recordName ? String(recordName) : fallbackName;
  return linkEl.outerHTML;
}

/** 生成文件列表的 HTML */
function renderFileListHtml(value: unknown) {
  return toValueArray(value)
    .map((item) => createFileLinkHtml(item))
    .filter((s) => isNotEmptyString(s))
    .join('<br/>');
}

/** 按选项把字段值转成选项名称，未匹配时打印原值 */
function mapValuesWithOptions(value: unknown, options: FormFieldOption[] = []) {
  const values = toValueArray(value);
  const labels = values
    .map((item) => {
      const matched = options.find(
        (option) =>
          option?.value === item ||
          String(option?.value ?? '') === String(item),
      );
      return escapeHtml(matched?.label ?? String(item));
    })
    .filter((s) => isNotEmptyString(s));
  return labels.join(', ');
}

/** 把地区树展开成编号到名称的映射 */
function flattenAreaTree(
  list: AreaNodeRespVO[] = [],
  map: Map<string, string> = new Map(),
) {
  list.forEach((item) => {
    if (item.id !== undefined) {
      map.set(String(item.id), item.name);
    }
    if (Array.isArray(item.children) && item.children.length > 0) {
      flattenAreaTree(item.children, map);
    }
  });
  return map;
}

/** 按名称映射把字段值转成名称，未匹配时打印原值 */
function mapValueWithLabelMap(
  value: unknown,
  labelMap: Map<string, string>,
  separator = ', ',
) {
  const values = toValueArray(value);
  const labels = values
    .map((item) => escapeHtml(labelMap.get(String(item)) ?? String(item)))
    .filter((s) => isNotEmptyString(s));
  return labels.length > 0
    ? labels.join(escapeHtml(separator))
    : formatPrimitiveValue(values);
}

/** 按表单字段类型，加载打印用的地区、部门、用户名称和接口选择器选项 */
async function loadPrintLookupMaps(formFieldsObj: FormFieldRule[]) {
  const hasAreaSelect = formFieldsObj.some(
    (item) => item.type === 'AreaSelect',
  );
  const hasUserSelect = formFieldsObj.some(
    (item) => item.type === 'UserSelect',
  );
  const hasDeptSelect = formFieldsObj.some(
    (item) => item.type === 'DeptSelect',
  );

  const [areaList, userList, deptList] = await Promise.all([
    hasAreaSelect ? getAreaTree() : Promise.resolve([]),
    hasUserSelect ? getSimpleUserList() : Promise.resolve([]),
    hasDeptSelect ? getSimpleDeptList() : Promise.resolve([]),
  ]);

  // 接口选择器：按组件配置请求选项，用于打印选项名称；请求失败时，打印原值
  const apiSelectOptionsMap = new Map<string, FormFieldOption[]>();
  await Promise.all(
    formFieldsObj
      .filter(
        (item) =>
          item.type === 'ApiSelect' &&
          getRuleProp(item, 'returnType') !== 'name',
      )
      .map(async (item) => {
        const key = getApiSelectKey(item);
        if (apiSelectOptionsMap.has(key)) {
          return;
        }
        apiSelectOptionsMap.set(key, []);
        try {
          apiSelectOptionsMap.set(
            key,
            (await getApiSelectOptions(getApiSelectProps(item))) ?? [],
          );
        } catch (error) {
          console.warn(
            `[loadPrintLookupMaps][接口选择器(${item.field}) 加载选项失败]`,
            error,
          );
        }
      }),
  );

  return {
    apiSelectOptionsMap,
    areaMap: flattenAreaTree(areaList as Array<AreaNodeRespVO>),
    deptMap: new Map(
      (deptList ?? []).map((item) => [String(item.id), item.name] as const),
    ),
    userMap: new Map(
      (userList ?? []).map(
        (item) => [String(item.id), item.nickname] as const,
      ),
    ),
  } satisfies PrintLookupMaps;
}

/** 接口选择器的配置：未设置的属性，使用组件的默认值 */
function getApiSelectProps(rule: FormFieldRule): Record<string, any> {
  return {
    method: 'GET',
    labelField: 'label',
    valueField: 'value',
    remoteField: 'label',
    ...rule.props,
  };
}

/** 接口选择器的选项缓存 key：相同配置的接口选择器，只请求一次 */
function getApiSelectKey(rule: FormFieldRule) {
  return JSON.stringify(getApiSelectProps(rule));
}

/** 按字段类型，把字段值格式化成打印用的 HTML */
function formatPrintField(
  rule: FormFieldRule,
  value: unknown,
  lookupMaps: PrintLookupMaps,
) {
  const type = String(rule.type ?? '');

  switch (type) {
    case 'ApiSelect': {
      // 未匹配到选项时（例如远程搜索、分页接口未返回该值），打印原值
      return mapValuesWithOptions(
        value,
        lookupMaps.apiSelectOptionsMap.get(getApiSelectKey(rule)),
      );
    }
    case 'AreaSelect': {
      const separator = String(getRuleProp(rule, 'separator') || '/');
      return mapValueWithLabelMap(value, lookupMaps.areaMap, separator);
    }
    case 'cascader':
    case 'checkbox':
    case 'radio':
    case 'select':
    case 'treeSelect': {
      const options = getRuleProp(rule, 'options');
      return Array.isArray(options) && options.length > 0
        ? mapValuesWithOptions(value, options as FormFieldOption[])
        : formatPrimitiveValue(value);
    }
    case 'date':
    case 'DatePicker':
    case 'datePicker':
    case 'daterange':
    case 'datetime':
    case 'datetimerange':
    case 'month':
    case 'monthrange':
    case 'RangePicker':
    case 'rangePicker':
    case 'TimePicker':
    case 'timePicker':
    case 'TimeRangePicker':
    case 'timeRangePicker': {
      return formatDateValue(value);
    }
    case 'DeptSelect': {
      if (String(getRuleProp(rule, 'returnType')) === 'name') {
        return formatPrimitiveValue(value);
      }
      return mapValueWithLabelMap(value, lookupMaps.deptMap);
    }
    case 'DictSelect': {
      const dictType = getRuleProp(rule, 'dictType');
      if (typeof dictType !== 'string' || !dictType) {
        return formatPrimitiveValue(value);
      }
      const valueTypeMap = {
        bool: 'boolean',
        int: 'number',
        str: 'string',
      } as const;
      const rawValueType = String(getRuleProp(rule, 'valueType') ?? '');
      const valueType =
        (valueTypeMap as Record<string, 'boolean' | 'number' | 'string'>)[
          rawValueType
        ] ?? 'string';
      const options = getDictOptions(dictType, valueType);
      return mapValuesWithOptions(value, options);
    }
    case 'Editor':
    case 'Tinymce': {
      return isEmptyValue(value) ? '' : String(value);
    }
    case 'FileUpload':
    case 'UploadFile': {
      return renderFileListHtml(value);
    }
    case 'IframeComponent': {
      const propsObj = rule.props;
      const propsUrl = isPrintableRecord(propsObj)
        ? String(getRecordValue(propsObj, 'url') ?? '')
        : '';
      const iframeUrl = isEmptyValue(value) ? propsUrl : String(value ?? '');
      return iframeUrl ? createFileLinkHtml(iframeUrl) : '';
    }
    case 'ImagesUpload':
    case 'ImageUpload':
    case 'UploadImg':
    case 'UploadImgs': {
      return renderImageListHtml(value);
    }
    case 'switch': {
      if (isEmptyValue(value)) return '否';
      const checkedVal =
        getRuleProp(rule, 'checkedValue') ?? getRuleProp(rule, 'activeValue');
      const isChecked =
        checkedVal !== undefined && checkedVal !== null
          ? value === checkedVal
          : Boolean(value);
      return isChecked ? '是' : '否';
    }
    case 'UserSelect': {
      if (String(getRuleProp(rule, 'returnType')) === 'name') {
        return formatPrimitiveValue(value);
      }
      return mapValueWithLabelMap(value, lookupMaps.userMap);
    }
    default: {
      return formatPrimitiveValue(value);
    }
  }
}

/** 获得子表单可打印的子字段：隐藏的子字段不打印 */
function getPrintSubFormFields(rule: FormFieldRule) {
  const subFormField = String(rule.field ?? '');
  return parseSubFormFields(rule).filter(
    (item) =>
      getSubFieldPermission(
        fieldsPermission.value?.[subFormField],
        fieldsPermission.value?.[
          getSubFieldPermissionField(subFormField, item.field)
        ],
      ) !== BpmFieldPermissionType.NONE,
  );
}

/** 子表单的子字段，是否都已隐藏 */
function isSubFormFieldsHidden(rule: FormFieldRule) {
  return (
    isSubForm(rule) &&
    parseSubFormFields(rule).length > 0 &&
    getPrintSubFormFields(rule).length === 0
  );
}

/** 子表单（表格表单、子表单）：按子字段权限打印成表格，隐藏的子字段不打印 */
function formatSubFormField(
  rule: FormFieldRule,
  value: unknown,
  lookupMaps: PrintLookupMaps,
) {
  const columns = getPrintSubFormFields(rule);
  const rows = toValueArray(value).filter((item) => isPrintableRecord(item));
  if (columns.length === 0 || rows.length === 0) {
    return '';
  }
  const tableEl = document.createElement('table');
  tableEl.setAttribute('class', 'w-full border-collapse');
  const headTr = document.createElement('tr');
  columns.forEach((column) => {
    const th = document.createElement('th');
    th.setAttribute('class', 'border border-black p-1.5');
    th.textContent = column.title;
    headTr.append(th);
  });
  tableEl.append(headTr);
  rows.forEach((row) => {
    const tr = document.createElement('tr');
    columns.forEach((column) => {
      const td = document.createElement('td');
      td.setAttribute('class', 'border border-black p-1.5');
      td.innerHTML = formatPrintField(
        column.rule,
        row[column.field],
        lookupMaps,
      );
      tr.append(td);
    });
    tableEl.append(tr);
  });
  return tableEl.outerHTML;
}

/** 初始化打印数据映射 */
function initPrintDataMap() {
  if (!printData.value) return;

  printDataMap.value.startUser =
    printData.value.processInstance.startUser?.nickname || '';
  printDataMap.value.startUserDept =
    printData.value.processInstance.startUser?.deptName || '';
  printDataMap.value.processName = printData.value.processInstance.name;
  printDataMap.value.processNum = String(
    printData.value.processInstance.id ?? '',
  );
  printDataMap.value.startTime = formatDate(
    printData.value.processInstance.startTime,
  );
  printDataMap.value.endTime = formatDate(
    printData.value.processInstance.endTime,
  );
  printDataMap.value.processStatus = String(
    getDictLabel(
      DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS,
      printData.value.processInstance.status,
    ) ?? '',
  );
  printDataMap.value.printUser = userName.value;
  printDataMap.value.printTime = printTime.value;
}

/** 生成打印模板的 HTML */
function getPrintTemplateHTML() {
  if (!printData.value?.printTemplateHtml) return '';

  const parser = new DOMParser();
  const doc = parser.parseFromString(
    printData.value.printTemplateHtml,
    'text/html',
  );

  // 替换 mentions
  const mentions = doc.querySelectorAll('[data-w-e-type="mention"]');
  mentions.forEach((item) => {
    const htmlElement = item as HTMLElement;
    const mentionId = JSON.parse(
      decodeURIComponent(htmlElement.dataset.info ?? ''),
    ).id;
    item.innerHTML = printDataMap.value[mentionId] ?? '';
  });

  // 替换流程记录
  const processRecords = doc.querySelectorAll(
    '[data-w-e-type="process-record"]',
  );
  const processRecordTable: Element = document.createElement('table');

  if (processRecords.length > 0) {
    // 构建流程记录 html
    processRecordTable.setAttribute('class', 'w-full border-collapse');

    const headTr = document.createElement('tr');
    const headTd = document.createElement('td');
    headTd.setAttribute('colspan', '2');
    headTd.setAttribute('class', 'border border-black p-1.5 text-center');
    headTd.textContent = '流程记录';
    headTr.append(headTd);
    processRecordTable.append(headTr);

    printData.value?.tasks.forEach((item) => {
      const tr = document.createElement('tr');
      const td1 = document.createElement('td');
      td1.setAttribute('class', 'border border-black p-1.5');
      td1.textContent = item.name;
      const td2 = document.createElement('td');
      td2.setAttribute('class', 'border border-black p-1.5');
      td2.textContent = item.description;
      tr.append(td1);
      tr.append(td2);
      processRecordTable.append(tr);
    });
  }

  processRecords.forEach((item) => {
    item.innerHTML = processRecordTable.outerHTML;
  });

  return doc.body.innerHTML;
}
</script>

<template>
  <Modal class="w-2/3">
    <div id="printDivTag" class="break-all">
      <!-- eslint-disable vue/no-v-html  使用自定义打印模板 -->
      <div
        v-if="printData?.printTemplateEnable"
        v-html="getPrintTemplateHTML()"
      ></div>
      <div v-else-if="printData">
        <h2 class="mb-3 text-center text-xl font-bold">
          {{ printData.processInstance.name }}
        </h2>
        <div class="mb-2 flex justify-between text-sm">
          <div>
            {{ `流程编号: ${printData.processInstance.id}` }}
          </div>
          <div>
            {{ `打印人员: ${userName}` }}
          </div>
        </div>
        <table class="mt-3 w-full border-collapse">
          <tbody>
            <tr>
              <td class="w-1/4 border border-black p-1.5">发起人</td>
              <td class="w-1/4 border border-black p-1.5">
                {{ printData.processInstance.startUser?.nickname }}
              </td>
              <td class="w-1/4 border border-black p-1.5">发起时间</td>
              <td class="w-1/4 border border-black p-1.5">
                {{ formatDate(printData.processInstance.startTime) }}
              </td>
            </tr>
            <tr>
              <td class="w-1/4 border border-black p-1.5">所属部门</td>
              <td class="w-1/4 border border-black p-1.5">
                {{ printData.processInstance.startUser?.deptName }}
              </td>
              <td class="w-1/4 border border-black p-1.5">流程状态</td>
              <td class="w-1/4 border border-black p-1.5">
                {{
                  getDictLabel(
                    DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS,
                    printData.processInstance.status,
                  )
                }}
              </td>
            </tr>
            <tr>
              <td
                class="w-full border border-black p-1.5 text-center"
                colspan="4"
              >
                <h4>表单内容</h4>
              </td>
            </tr>
            <tr v-for="item in formFields" :key="item.id">
              <td class="w-1/5 border border-black p-1.5">
                {{ item.name }}
              </td>
              <td class="w-4/5 border border-black p-1.5" colspan="3">
                <div v-html="item.html"></div>
              </td>
            </tr>
          </tbody>
        </table>
        <!-- 业务表单：独立成块渲染，不嵌入表格单元格，避免宽度与分页受限 -->
        <div
          v-if="BusinessFormComponent && formFields.length === 0"
          class="mt-3"
        >
          <component
            :is="BusinessFormComponent"
            :id="printData.processInstance.businessKey"
            :readonly="true"
            :print-mode="true"
          />
        </div>
        <table class="mt-3 w-full border-collapse">
          <tbody>
            <tr>
              <td
                class="w-full border border-black p-1.5 text-center"
                colspan="4"
              >
                <h4>流程记录</h4>
              </td>
            </tr>
            <tr v-for="item in printData.tasks" :key="item.id">
              <td class="w-1/5 border border-black p-1.5">
                {{ item.name }}
              </td>
              <td class="w-4/5 border border-black p-1.5" colspan="3">
                {{ item.description }}
                <div v-if="item.signPicUrl && item.signPicUrl.length > 0">
                  <img class="h-10 w-[90px]" :src="item.signPicUrl" alt="" />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <template #footer>
      <div class="flex justify-end gap-2">
        <ElButton @click="modalApi.close()">取 消</ElButton>
        <ElButton v-print="printObj" type="primary">打 印</ElButton>
      </div>
    </template>
  </Modal>
</template>
