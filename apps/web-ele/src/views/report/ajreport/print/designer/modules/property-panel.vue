<!-- 设计器属性面板：按选中元素实际支持、且在允许清单里的属性逐项生成；未选中元素时编辑纸张与面板 -->
<script lang="ts" setup>
import type {
  DesignSelection,
  PrintOptionMeta,
} from '@vben/plugins/ajreport/runtime';

import { computed, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import {
  isSafeImageSrc,
  isSafePaperNumberFormat,
  PRINT_PAPER_PRESETS,
} from '@vben/plugins/ajreport';
import { PRINT_OPTION_CATALOG } from '@vben/plugins/ajreport/runtime';

import {
  ElButton,
  ElColorPicker,
  ElForm,
  ElFormItem,
  ElMessage,
  ElOption,
  ElSelect,
  ElSwitch,
} from 'element-plus';

import DraftInput from './draft-input.vue';
import OptionEditor from './option-editor.vue';
import TableColumnsEditor from './table-columns-editor.vue';

defineOptions({ name: 'PrintPropertyPanel' });

const props = defineProps<{
  columnFieldOptions: { label: string; value: string }[];
  fieldOptions: { label: string; value: string }[];
  panelOptions: Record<string, any>;
  selection: DesignSelection | null;
}>();

const emit = defineEmits<{
  option: [key: string, value: any];
  geometry: [patch: Record<string, number>];
  columns: [columns: any[][]];
  panel: [patch: Record<string, any>];
  delete: [];
}>();

const catalog = PRINT_OPTION_CATALOG;

const GEOMETRY_KEYS = ['left', 'top', 'width', 'height'] as const;
const GEOMETRY_LABELS: Record<string, string> = {
  left: '左',
  top: '上',
  width: '宽',
  height: '高',
};

const GROUP_DEFINITIONS: { keys: string[]; title: string }[] = [
  {
    title: '内容',
    keys: [
      'title',
      'testData',
      'textType',
      'dataType',
      'format',
      'hideTitle',
      'upperCase',
    ],
  },
  {
    title: '文字',
    keys: [
      'fontFamily',
      'fontSize',
      'fontWeight',
      'color',
      'letterSpacing',
      'lineHeight',
      'textAlign',
      'textContentVerticalAlign',
      'textContentWrap',
      'textDecoration',
      'longTextIndent',
      'leftSpaceRemoved',
    ],
  },
  {
    title: '边框与背景',
    keys: [
      'backgroundColor',
      'borderColor',
      'borderWidth',
      'borderStyle',
      'borderRadius',
      'borderLeft',
      'borderTop',
      'borderRight',
      'borderBottom',
      'contentPaddingLeft',
      'contentPaddingTop',
      'contentPaddingRight',
      'contentPaddingBottom',
      'paddingLeft',
      'paddingRight',
    ],
  },
  {
    title: '条码与二维码',
    keys: [
      'barcodeMode',
      'barcodeType',
      'barColor',
      'barWidth',
      'barAutoWidth',
      'barTextMode',
      'qrcodeType',
      'qrCodeLevel',
    ],
  },
  { title: '图片', keys: ['fit'] },
  {
    title: '表格',
    keys: [
      'tableBorder',
      'tableHeaderBorder',
      'tableHeaderCellBorder',
      'tableHeaderRowHeight',
      'tableHeaderBackground',
      'tableHeaderFontSize',
      'tableHeaderFontWeight',
      'tableHeaderRepeat',
      'tableFooterRepeat',
      'tableBodyRowHeight',
      'tableBodyRowBorder',
      'tableBodyCellBorder',
      'tableFooterBorder',
      'tableFooterCellBorder',
      'maxRows',
      'autoCompletion',
      'gridColumns',
      'gridColumnsGutter',
      'gridColumnsDirection',
      'groupFields',
      'groupSequenceContinue',
      'rowsColumnsMergeClean',
      'align',
      'vAlign',
      'halign',
    ],
  },
  {
    title: '分页与显示',
    keys: [
      'pageBreak',
      'showInPage',
      'unShowInPage',
      'fixed',
      'axis',
      'lHeight',
      'transform',
      'zIndex',
    ],
  },
]; // 元素属性分组：未列出的允许属性归到“其他”

const SPECIAL_KEYS = new Set([
  'columns',
  'field',
  'height',
  'left',
  'src',
  'top',
  'width',
]);

interface OptionItem {
  key: string;
  meta: PrintOptionMeta;
}

/** 选中元素是否支持该属性 */
function has(key: string) {
  return !!props.selection?.optionNames.includes(key);
}

const groups = computed(() => {
  if (!props.selection) {
    return [];
  }
  const available = props.selection.optionNames.filter(
    (key) => !SPECIAL_KEYS.has(key) && catalog[key],
  );
  const used = new Set<string>();
  const toItems = (keys: string[]): OptionItem[] =>
    keys.flatMap((key) => {
      const meta = catalog[key];
      return meta ? [{ key, meta }] : [];
    });
  const result = GROUP_DEFINITIONS.map((group) => {
    const keys = group.keys.filter((key) => available.includes(key));
    keys.forEach((key) => used.add(key));
    return {
      title: group.title,
      items: toItems(keys),
    };
  });
  const others = available.filter((key) => !used.has(key));
  if (others.length > 0) {
    result.push({ title: '其他', items: toItems(others) });
  }
  return result.filter((group) => group.items.length > 0);
}); // 选中元素的属性分组：只列元素支持、且在允许清单里的属性；位置、字段等单独编辑的属性不重复列出

/** 修改元素属性 */
function emitOption(key: string, value: any) {
  return emit('option', key, value);
}

/** 修改图片地址：不安全的地址提示并忽略 */
function handleImageSrc(value: string) {
  if (!isSafeImageSrc(value)) {
    ElMessage.warning('图片地址只允许本站路径、http(s) 或栅格图片 data URL');
    return;
  }
  emitOption('src', value);
}

// 字段下拉：选项之外的字段输入后按回车（allow-create）或失焦提交
const searchText = ref('');

/** 按名称匹配字段 */
function matchOption(input: string, option?: Record<string, any>) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

const filteredFieldOptions = computed(() =>
  props.fieldOptions.filter((item) => matchOption(searchText.value, item)),
);

/** 选中字段 */
function handleFieldChange(value: any) {
  searchText.value = '';
  emitOption('field', value ?? '');
}

/** 提交输入的字段 */
function commitSearch() {
  const text = searchText.value;
  searchText.value = '';
  if (text && text !== (props.selection?.options.field || '')) {
    emitOption('field', text);
  }
}

/** 下拉收起（失焦）时提交未选择的输入文本 */
function handleFieldVisibleChange(visible: boolean) {
  if (!visible) {
    commitSearch();
  }
}

// ========== 纸张与面板 ==========

const PANEL_OPTIONS: OptionItem[] = [
  'paperNumberDisabled',
  'paperNumberContinue',
  'orient',
  'fontFamily',
  'leftOffset',
  'topOffset',
  'firstPaperFooter',
  'evenPaperFooter',
  'oddPaperFooter',
  'lastPaperFooter',
  'panelPaperRule',
  'panelPageRule',
].flatMap((key) => {
  const meta = catalog[key];
  return meta ? [{ key, meta }] : [];
});

const PAPER_PRESET_OPTIONS = PRINT_PAPER_PRESETS.map((item) => ({
  label: item.label,
  value: item.key,
}));

const LAYOUT_TYPE_OPTIONS = [
  { label: '纵向', value: 'column' },
  { label: '横向', value: 'row' },
];

const paperPresetKey = computed(
  () =>
    PRINT_PAPER_PRESETS.find(
      (item) =>
        item.width === props.panelOptions.width &&
        item.height === props.panelOptions.height,
    )?.key,
); // 当前宽高对应的常用纸张；不匹配时为空，显示「自定义」

/** 选择常用纸张：写回宽高 */
function handlePaperPreset(key: any) {
  const preset = PRINT_PAPER_PRESETS.find((item) => item.key === key);
  if (preset) {
    emit('panel', { width: preset.width, height: preset.height });
  }
}

/** 修改页码格式：只允许文字与页码占位符，清空时回到默认格式 */
function handlePaperNumberFormat(value: string) {
  if (value && !isSafePaperNumberFormat(value)) {
    ElMessage.warning(
      `页码格式只允许文字与 \${paperNo}、\${paperCount} 占位符`,
    );
    return;
  }
  emit('panel', { paperNumberFormat: value || undefined });
}

const watermark = computed<Record<string, any>>(
  () => props.panelOptions.watermarkOptions || {},
);
/** 修改水印：去掉未设置的项；没有水印文字时整体移除水印 */
function setWatermark(patch: Record<string, any>) {
  const next = { ...watermark.value, ...patch };
  Object.keys(next).forEach(
    (key) => next[key] === undefined && Reflect.deleteProperty(next, key),
  );
  emit('panel', { watermarkOptions: next.content ? next : undefined });
}

const layout = computed<Record<string, any>>(
  () => props.panelOptions.panelLayoutOptions || {},
);
/** 修改面板排列：与已有排列项合并 */
function setLayout(patch: Record<string, any>) {
  emit('panel', { panelLayoutOptions: { ...layout.value, ...patch } });
}
</script>

<template>
  <div class="aj-print-property-panel px-3 pb-4">
    <template v-if="selection">
      <!-- 标题吸顶：属性多时滚动仍能看到当前元素与删除按钮 -->
      <div
        class="bg-card border-border sticky top-0 z-[1] flex items-center justify-between border-b py-2.5 font-semibold"
      >
        <span>{{ selection.title }}（{{ selection.type }}）</span>
        <ElButton size="small" type="danger" link @click="emit('delete')">
          <IconifyIcon class="mr-1 inline-block" icon="ep:delete" />
          删除
        </ElButton>
      </div>
      <ElForm label-position="top" size="small" @submit.prevent>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          位置与尺寸（pt）
        </div>
        <div class="grid grid-cols-2 gap-x-2">
          <ElFormItem
            v-for="key in GEOMETRY_KEYS"
            :key="key"
            class="!mb-2"
            :label="GEOMETRY_LABELS[key]"
          >
            <DraftInput
              :min="0"
              :precision="1"
              :step="1"
              :value="selection.options[key]"
              type="number"
              @change="
                (value: null | number) =>
                  emit('geometry', { [key]: value ?? 0 })
              "
            />
          </ElFormItem>
        </div>
        <ElFormItem
          v-if="has('field')"
          class="!mb-2"
          label="字段（a.b 路径，表格填明细数组路径）"
        >
          <ElSelect
            :filter-method="(text: string) => (searchText = text)"
            :model-value="selection.options.field || undefined"
            allow-create
            clearable
            default-first-option
            filterable
            placeholder="选择或输入字段"
            style="width: 100%"
            @change="handleFieldChange"
            @visible-change="handleFieldVisibleChange"
          >
            <ElOption
              v-for="item in filteredFieldOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem
          v-if="has('src')"
          class="!mb-2"
          label="图片地址（本站路径、http(s) 或栅格图片 data URL）"
        >
          <DraftInput
            :value="selection.options.src"
            clearable
            @change="(value: string) => handleImageSrc(value)"
          />
        </ElFormItem>
        <template v-for="group in groups" :key="group.title">
          <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
            {{ group.title }}
          </div>
          <ElFormItem
            v-for="item in group.items"
            :key="item.key"
            class="!mb-2"
            :label="item.meta.label"
          >
            <OptionEditor
              :meta="item.meta"
              :name="item.key"
              :value="selection.options[item.key]"
              @change="(value: any) => emitOption(item.key, value)"
            />
          </ElFormItem>
        </template>
        <template v-if="selection.type === 'table'">
          <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
            表格列
          </div>
          <TableColumnsEditor
            :columns="selection.options.columns || []"
            :field-options="columnFieldOptions"
            @change="(columns: any[][]) => emit('columns', columns)"
          />
        </template>
      </ElForm>
    </template>

    <template v-else>
      <div
        class="bg-card border-border sticky top-0 z-[1] flex items-center justify-between border-b py-2.5 font-semibold"
      >
        <span>纸张与面板</span>
      </div>
      <ElForm label-position="top" size="small" @submit.prevent>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          纸张（mm）
        </div>
        <ElFormItem class="!mb-2" label="常用纸张">
          <ElSelect
            :model-value="paperPresetKey"
            placeholder="自定义"
            style="width: 100%"
            @change="handlePaperPreset"
          >
            <ElOption
              v-for="item in PAPER_PRESET_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </ElFormItem>
        <div class="grid grid-cols-2 gap-x-2">
          <ElFormItem class="!mb-2" label="宽">
            <DraftInput
              :max="2000"
              :min="10"
              :precision="1"
              :value="panelOptions.width"
              type="number"
              @change="
                (value: null | number) =>
                  value && emit('panel', { width: value })
              "
            />
          </ElFormItem>
          <ElFormItem class="!mb-2" label="高">
            <DraftInput
              :max="5000"
              :min="10"
              :precision="1"
              :value="panelOptions.height"
              type="number"
              @change="
                (value: null | number) =>
                  value && emit('panel', { height: value })
              "
            />
          </ElFormItem>
          <ElFormItem class="!mb-2" label="页眉线（pt）">
            <DraftInput
              :min="0"
              :value="panelOptions.paperHeader"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperHeader: value ?? 0 })
              "
            />
          </ElFormItem>
          <ElFormItem class="!mb-2" label="页脚线（pt）">
            <DraftInput
              :min="0"
              :value="panelOptions.paperFooter"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperFooter: value ?? 0 })
              "
            />
          </ElFormItem>
        </div>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          页码
        </div>
        <ElFormItem
          class="!mb-2"
          label="页码格式（只允许 ${paperNo}、${paperCount} 占位符）"
        >
          <DraftInput
            :value="panelOptions.paperNumberFormat"
            clearable
            placeholder="默认：${paperNo}-${paperCount}"
            @change="handlePaperNumberFormat"
          />
        </ElFormItem>
        <div class="grid grid-cols-2 gap-x-2">
          <ElFormItem class="!mb-2" label="页码左（pt）">
            <DraftInput
              :value="panelOptions.paperNumberLeft"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperNumberLeft: value ?? undefined })
              "
            />
          </ElFormItem>
          <ElFormItem class="!mb-2" label="页码上（pt）">
            <DraftInput
              :value="panelOptions.paperNumberTop"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperNumberTop: value ?? undefined })
              "
            />
          </ElFormItem>
        </div>
        <ElFormItem
          v-for="item in PANEL_OPTIONS"
          :key="item.key"
          class="!mb-2"
          :label="item.meta.label"
        >
          <OptionEditor
            :meta="item.meta"
            :name="item.key"
            :value="panelOptions[item.key]"
            @change="(value: any) => emit('panel', { [item.key]: value })"
          />
        </ElFormItem>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          水印
        </div>
        <ElFormItem class="!mb-2" label="水印文字">
          <DraftInput
            :value="watermark.content"
            clearable
            @change="(value: string) => setWatermark({ content: value })"
          />
        </ElFormItem>
        <div class="grid grid-cols-2 gap-x-2">
          <ElFormItem class="!mb-2" label="颜色">
            <div class="flex w-full items-center gap-1.5">
              <!-- 取色值统一为小写六位 hex -->
              <ElColorPicker
                :model-value="watermark.fillstyle || ''"
                color-format="hex"
                @change="
                  (value: null | string) =>
                    setWatermark({
                      fillstyle: value?.toLowerCase() || undefined,
                    })
                "
              />
              <DraftInput
                :value="watermark.fillstyle"
                clearable
                @change="
                  (value: string) =>
                    setWatermark({ fillstyle: value || undefined })
                "
              />
            </div>
          </ElFormItem>
          <ElFormItem class="!mb-2" label="字号（px）">
            <DraftInput
              :min="6"
              :value="
                watermark.fontSize ? parseFloat(watermark.fontSize) : undefined
              "
              type="number"
              @change="
                (value: null | number) =>
                  setWatermark({ fontSize: value ? `${value}px` : undefined })
              "
            />
          </ElFormItem>
          <ElFormItem class="!mb-2" label="旋转角度">
            <DraftInput
              :value="watermark.rotate"
              type="number"
              @change="
                (value: null | number) =>
                  setWatermark({ rotate: value ?? undefined })
              "
            />
          </ElFormItem>
          <ElFormItem class="!mb-2" label="附加时间">
            <ElSwitch
              :model-value="!!watermark.timestamp"
              @change="(value: any) => setWatermark({ timestamp: !!value })"
            />
          </ElFormItem>
        </div>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          面板排列
        </div>
        <div class="grid grid-cols-2 gap-x-2">
          <ElFormItem class="!mb-2" label="排列方式">
            <ElSelect
              :model-value="layout.layoutType || 'column'"
              style="width: 100%"
              @change="(value: any) => setLayout({ layoutType: value })"
            >
              <ElOption
                v-for="item in LAYOUT_TYPE_OPTIONS"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem class="!mb-2" label="间隔（mm）">
            <DraftInput
              :min="0"
              :value="layout.layoutRowGap"
              type="number"
              @change="
                (value: null | number) =>
                  setLayout({
                    layoutRowGap: value ?? undefined,
                    layoutColumnGap: value ?? undefined,
                  })
              "
            />
          </ElFormItem>
        </div>
      </ElForm>
    </template>
  </div>
</template>
