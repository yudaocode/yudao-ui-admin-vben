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

import { Button, Form, FormItem, message, Select, Switch } from 'antdv-next';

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
    message.warning('图片地址只允许本站路径、http(s) 或栅格图片 data URL');
    return;
  }
  emitOption('src', value);
}

// 字段下拉：选项之外的字段输入后按回车或失焦提交
const searchText = ref('');

/** 按名称匹配字段 */
function matchOption(input: string, option?: Record<string, any>) {
  return String(option?.label ?? '')
    .toLowerCase()
    .includes(input.toLowerCase());
}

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

/** 回车且没有匹配项时提交输入的字段 */
function handleFieldKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || !searchText.value) {
    return;
  }
  const hasMatch = props.fieldOptions.some((item) =>
    matchOption(searchText.value, item),
  );
  if (!hasMatch) {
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
    message.warning(`页码格式只允许文字与 \${paperNo}、\${paperCount} 占位符`);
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

const watermarkColor = computed(() =>
  /^#[0-9a-f]{6}$/i.test(watermark.value.fillstyle || '')
    ? watermark.value.fillstyle
    : '#000000',
); // 水印颜色：原生取色框只接受六位 hex，空值时仅回退展示 #000000，不改动外部值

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
        <Button danger size="small" type="link" @click="emit('delete')">
          <IconifyIcon class="mr-1 inline-block" icon="ep:delete" />
          删除
        </Button>
      </div>
      <Form layout="vertical" size="small" @submit.prevent>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          位置与尺寸（pt）
        </div>
        <div class="grid grid-cols-2 gap-x-2">
          <FormItem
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
          </FormItem>
        </div>
        <FormItem
          v-if="has('field')"
          class="!mb-2"
          label="字段（a.b 路径，表格填明细数组路径）"
        >
          <Select
            :filter-option="matchOption"
            :options="fieldOptions"
            :value="selection.options.field || undefined"
            allow-clear
            placeholder="选择或输入字段"
            show-search
            style="width: 100%"
            @blur="commitSearch"
            @change="handleFieldChange"
            @input-keydown="handleFieldKeydown"
            @search="(text: string) => (searchText = text)"
          />
        </FormItem>
        <FormItem
          v-if="has('src')"
          class="!mb-2"
          label="图片地址（本站路径、http(s) 或栅格图片 data URL）"
        >
          <DraftInput
            :value="selection.options.src"
            clearable
            @change="(value: string) => handleImageSrc(value)"
          />
        </FormItem>
        <template v-for="group in groups" :key="group.title">
          <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
            {{ group.title }}
          </div>
          <FormItem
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
          </FormItem>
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
      </Form>
    </template>

    <template v-else>
      <div
        class="bg-card border-border sticky top-0 z-[1] flex items-center justify-between border-b py-2.5 font-semibold"
      >
        <span>纸张与面板</span>
      </div>
      <Form layout="vertical" size="small" @submit.prevent>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          纸张（mm）
        </div>
        <FormItem class="!mb-2" label="常用纸张">
          <Select
            :options="PAPER_PRESET_OPTIONS"
            :value="paperPresetKey"
            placeholder="自定义"
            style="width: 100%"
            @change="handlePaperPreset"
          />
        </FormItem>
        <div class="grid grid-cols-2 gap-x-2">
          <FormItem class="!mb-2" label="宽">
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
          </FormItem>
          <FormItem class="!mb-2" label="高">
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
          </FormItem>
          <FormItem class="!mb-2" label="页眉线（pt）">
            <DraftInput
              :min="0"
              :value="panelOptions.paperHeader"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperHeader: value ?? 0 })
              "
            />
          </FormItem>
          <FormItem class="!mb-2" label="页脚线（pt）">
            <DraftInput
              :min="0"
              :value="panelOptions.paperFooter"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperFooter: value ?? 0 })
              "
            />
          </FormItem>
        </div>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          页码
        </div>
        <FormItem
          class="!mb-2"
          label="页码格式（只允许 ${paperNo}、${paperCount} 占位符）"
        >
          <DraftInput
            :value="panelOptions.paperNumberFormat"
            clearable
            placeholder="默认：${paperNo}-${paperCount}"
            @change="handlePaperNumberFormat"
          />
        </FormItem>
        <div class="grid grid-cols-2 gap-x-2">
          <FormItem class="!mb-2" label="页码左（pt）">
            <DraftInput
              :value="panelOptions.paperNumberLeft"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperNumberLeft: value ?? undefined })
              "
            />
          </FormItem>
          <FormItem class="!mb-2" label="页码上（pt）">
            <DraftInput
              :value="panelOptions.paperNumberTop"
              type="number"
              @change="
                (value: null | number) =>
                  emit('panel', { paperNumberTop: value ?? undefined })
              "
            />
          </FormItem>
        </div>
        <FormItem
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
        </FormItem>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          水印
        </div>
        <FormItem class="!mb-2" label="水印文字">
          <DraftInput
            :value="watermark.content"
            clearable
            @change="(value: string) => setWatermark({ content: value })"
          />
        </FormItem>
        <div class="grid grid-cols-2 gap-x-2">
          <FormItem class="!mb-2" label="颜色">
            <div class="flex w-full items-center gap-1.5">
              <input
                :value="watermarkColor"
                class="h-8 w-14 cursor-pointer rounded border border-solid border-border bg-background p-0.5"
                type="color"
                @input="
                  (event: Event) =>
                    setWatermark({
                      fillstyle:
                        (event.target as HTMLInputElement).value || undefined,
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
          </FormItem>
          <FormItem class="!mb-2" label="字号（px）">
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
          </FormItem>
          <FormItem class="!mb-2" label="旋转角度">
            <DraftInput
              :value="watermark.rotate"
              type="number"
              @change="
                (value: null | number) =>
                  setWatermark({ rotate: value ?? undefined })
              "
            />
          </FormItem>
          <FormItem class="!mb-2" label="附加时间">
            <Switch
              :checked="!!watermark.timestamp"
              @change="(value: any) => setWatermark({ timestamp: !!value })"
            />
          </FormItem>
        </div>
        <div class="text-muted-foreground mb-1.5 mt-3 text-xs font-semibold">
          面板排列
        </div>
        <div class="grid grid-cols-2 gap-x-2">
          <FormItem class="!mb-2" label="排列方式">
            <Select
              :options="LAYOUT_TYPE_OPTIONS"
              :value="layout.layoutType || 'column'"
              style="width: 100%"
              @change="(value: any) => setLayout({ layoutType: value })"
            />
          </FormItem>
          <FormItem class="!mb-2" label="间隔（mm）">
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
          </FormItem>
        </div>
      </Form>
    </template>
  </div>
</template>
