<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import {
  AJ_EXCEL_CHART_TYPES,
  changeChartType,
  refreshChartOptions,
} from '@vben/plugins/ajreport/runtime';

import {
  ElButton,
  ElCheckbox,
  ElDialog,
  ElDivider,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElOption,
  ElOptionGroup,
  ElPopconfirm,
  ElRadio,
  ElRadioGroup,
  ElSelect,
  ElSwitch,
  ElTooltip,
} from 'element-plus';

/**
 * Excel 设计器右侧的图表设置（上游跟进 AF.24）：原图表插件的设置面板换引擎后重做。
 * 常用项做成表单（类型、数据区域、标题行列、转置、系列顺序、标题、图例、提示、坐标轴）；
 * 其余设置项（各项的字体、位置偏移、坐标轴刻度与网格、系列样式等）在「高级设置」里按原结构编辑，能力不减。
 * 图表设置的结构不变（见运行时的 excel-chart.ts），本面板只改其中的值，每次修改把完整的新设置交给设计器。
 */
defineOptions({ name: 'ReportAjExcelChartPanel' });

const props = defineProps<{
  // 图表设置 chartOptions
  options: Record<string, any>;
}>();

const emit = defineEmits<{
  // 设置有修改：完整的新设置
  change: [options: Record<string, any>];
  remove: [];
  // 把表格里当前选中的区域设为数据区域
  useSelection: [];
}>();

/** 标题、图例的位置：水平 left、center、right 与垂直 top、middle、bottom 的组合，同原设置 */
const POSITIONS = [
  { value: 'left-top', label: '左上' },
  { value: 'center-top', label: '顶部居中' },
  { value: 'right-top', label: '右上' },
  { value: 'left-middle', label: '左侧居中' },
  { value: 'right-middle', label: '右侧居中' },
  { value: 'left-bottom', label: '左下' },
  { value: 'center-bottom', label: '底部居中' },
  { value: 'right-bottom', label: '右下' },
];

/** 深拷贝：图表设置是纯 JSON，改副本后整体交给设计器，不改 props */
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

/** 表单读的设置：缺的部分补空对象，免得模板里逐层判空 */
const form = computed(() => {
  const config = props.options.defaultOption ?? {};
  return {
    title: config.title ?? {},
    subtitle: config.subtitle ?? {},
    legend: config.legend ?? {},
    tooltip: config.tooltip ?? {},
    axis: config.axis ?? {},
  };
});

// 标题、副标题的输入框：用本地的值承接键入，
// 每次键入都写回图表，不等失焦，保存时图表里已是最新的文字；图表设置从外部变化（换了图表、高级设置）时同步过来
const titleText = ref('');
const subtitleText = ref('');
watch(
  () => [form.value.title.text, form.value.subtitle.text],
  ([title, subtitle]) => {
    titleText.value = title ?? '';
    subtitleText.value = subtitle ?? '';
  },
  { immediate: true },
);

const isPie = computed(
  () => String(props.options.chartAllType || '').split('|')[1] === 'pie',
);

/** 按显示顺序排好的系列名 */
const seriesNames = computed<string[]>(() => {
  const labels: any[] = props.options.chartDataCache?.label ?? [];
  const order = props.options.chartDataSeriesOrder;
  if (!order || order.length !== labels.length) {
    return labels.map(String);
  }
  const result: string[] = [];
  labels.forEach((label, index) => {
    result[order[index]] = String(label);
  });
  return result;
});

/** 改顶层设置后重新生成系列 */
function update(changes: Record<string, any>) {
  emit('change', refreshChartOptions({ ...clone(props.options), ...changes }));
}

/** 换图表类型或样式：各系列按新类型的默认样式重建 */
function changeType(chartAllType: any) {
  emit('change', changeChartType(props.options, String(chartAllType)));
}

/** 开关标题行、标题列：开时标题占第一行（列） */
function changeTitle(key: 'rangeColCheck' | 'rangeRowCheck', exits: boolean) {
  update({ [key]: { exits, range: [0, 0] } });
}

/** 把排在 position 位的系列上移或下移一位 */
function moveSeries(position: number, step: number) {
  const count = seriesNames.value.length;
  const target = position + step;
  if (target < 0 || target >= count) {
    return;
  }
  const current = props.options.chartDataSeriesOrder;
  const order: Record<string, number> = { length: count };
  for (let i = 0; i < count; i++) {
    order[i] = current && current.length === count ? current[i] : i;
  }
  for (let i = 0; i < count; i++) {
    if (order[i] === position) {
      order[i] = target;
    } else if (order[i] === target) {
      order[i] = position;
    }
  }
  update({ chartDataSeriesOrder: order });
}

/** 改 defaultOption 里的一组设置 */
function patch(key: string, changes: Record<string, any>) {
  const options = clone(props.options);
  options.defaultOption = options.defaultOption ?? {};
  options.defaultOption[key] = {
    ...options.defaultOption[key],
    ...changes,
  };
  emit('change', refreshChartOptions(options));
}

/** 改一条坐标轴（xAxisDown、yAxisLeft 等）的设置 */
function patchAxis(key: string, changes: Record<string, any>) {
  const options = clone(props.options);
  options.defaultOption = options.defaultOption ?? {};
  options.defaultOption.axis = options.defaultOption.axis ?? {};
  options.defaultOption.axis[key] = {
    ...options.defaultOption.axis[key],
    ...changes,
  };
  emit('change', refreshChartOptions(options));
}

const advancedVisible = ref(false);
const advancedText = ref('');

/** 打开高级设置：把 defaultOption 格式化成 JSON 文本编辑 */
function openAdvanced() {
  const config = clone(props.options.defaultOption ?? {});
  // 由数据区域生成的部分不放进来
  delete config.seriesData;
  advancedText.value = JSON.stringify(config, null, 2);
  advancedVisible.value = true;
}

/** 应用高级设置：校验是 JSON 对象后整体替换 defaultOption，再按数据区域重新生成系列 */
function applyAdvanced() {
  // 1. 解析并校验
  let config: Record<string, any>;
  try {
    config = JSON.parse(advancedText.value);
  } catch {
    ElMessage.error('不是合法的 JSON');
    return;
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    ElMessage.error('高级设置必须是 JSON 对象');
    return;
  }
  // 2. 替换设置并重新生成系列
  const options = clone(props.options);
  options.defaultOption = config;
  emit('change', refreshChartOptions(options));
  advancedVisible.value = false;
}
</script>

<template>
  <ElForm label-width="78px" label-position="left" class="aj-excel-chart-panel">
    <ElFormItem label="图表类型">
      <ElSelect
        :model-value="options.chartAllType"
        class="w-full"
        @change="changeType"
      >
        <ElOptionGroup
          v-for="group in AJ_EXCEL_CHART_TYPES"
          :key="group.type"
          :label="group.name"
        >
          <ElOption
            v-for="item in group.styles"
            :key="item.style"
            :label="item.name"
            :value="`echarts|${group.type}|${item.style}`"
          />
        </ElOptionGroup>
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="数据区域">
      <ElInput :model-value="options.rangeTxt" readonly />
      <ElTooltip content="把表格里当前选中的区域设为数据区域" placement="top">
        <ElButton class="mt-1.5" size="small" @click="emit('useSelection')">
          取当前选区
        </ElButton>
      </ElTooltip>
    </ElFormItem>
    <!-- 导入的显式系列（seriesRefs）：系列名、分类按各系列的引用，标题行列与方向固定 -->
    <template v-if="!options.seriesRefs">
      <ElFormItem label="标题行">
        <ElSwitch
          :model-value="!!options.rangeRowCheck?.exits"
          @change="(value) => changeTitle('rangeRowCheck', !!value)"
        />
        <span class="text-muted-foreground ml-2 text-xs">首行是系列名</span>
      </ElFormItem>
      <ElFormItem label="标题列">
        <ElSwitch
          :model-value="!!options.rangeColCheck?.exits"
          @change="(value) => changeTitle('rangeColCheck', !!value)"
        />
        <span class="text-muted-foreground ml-2 text-xs">首列是分类名</span>
      </ElFormItem>
      <ElFormItem label="转置">
        <ElSwitch
          :model-value="!!options.rangeConfigCheck"
          @change="(value) => update({ rangeConfigCheck: !!value })"
        />
        <span class="text-muted-foreground ml-2 text-xs">按行出系列</span>
      </ElFormItem>
    </template>
    <ElFormItem v-if="seriesNames.length > 1" label="系列顺序">
      <div class="w-full">
        <div
          v-for="(name, position) in seriesNames"
          :key="position"
          class="flex items-center leading-[26px]"
        >
          <span class="min-w-0 flex-auto truncate">{{ name }}</span>
          <ElButton
            link
            type="primary"
            size="small"
            :disabled="position === 0"
            @click="moveSeries(position, -1)"
          >
            <IconifyIcon icon="ep:top" />
          </ElButton>
          <ElButton
            link
            type="primary"
            size="small"
            :disabled="position === seriesNames.length - 1"
            @click="moveSeries(position, 1)"
          >
            <IconifyIcon icon="ep:bottom" />
          </ElButton>
        </div>
      </div>
    </ElFormItem>
    <ElDivider class="!my-2" />
    <ElFormItem label="标题">
      <ElSwitch
        :model-value="!!form.title.show"
        @change="(value) => patch('title', { show: !!value })"
      />
    </ElFormItem>
    <ElFormItem v-if="form.title.show" label="标题文字">
      <ElInput
        v-model="titleText"
        @input="(value: string) => patch('title', { text: value })"
      />
    </ElFormItem>
    <ElFormItem v-if="form.title.show" label="副标题">
      <ElInput
        v-model="subtitleText"
        @input="
          (value: string) => patch('subtitle', { text: value, show: !!value })
        "
      />
    </ElFormItem>
    <ElFormItem label="图例">
      <ElSwitch
        :model-value="form.legend.show !== false"
        @change="(value) => patch('legend', { show: !!value })"
      />
    </ElFormItem>
    <ElFormItem v-if="form.legend.show !== false" label="图例位置">
      <ElSelect
        :model-value="form.legend.position?.value"
        class="w-full"
        @change="
          (value: any) =>
            patch('legend', { position: { ...form.legend.position, value } })
        "
      >
        <ElOption
          v-for="item in POSITIONS"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem v-if="form.legend.show !== false" label="图例方向">
      <ElRadioGroup
        :model-value="form.legend.position?.direction || 'horizontal'"
        @change="
          (value: any) =>
            patch('legend', {
              position: { ...form.legend.position, direction: value },
            })
        "
      >
        <ElRadio value="horizontal">横排</ElRadio>
        <ElRadio value="vertical">竖排</ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem label="提示">
      <ElSwitch
        :model-value="form.tooltip.show !== false"
        @change="(value) => patch('tooltip', { show: !!value })"
      />
    </ElFormItem>
    <template v-if="!isPie">
      <ElFormItem label="横轴">
        <ElSwitch
          :model-value="form.axis.xAxisDown?.show !== false"
          @change="(value) => patchAxis('xAxisDown', { show: !!value })"
        />
        <ElCheckbox
          class="ml-3"
          :model-value="!!form.axis.xAxisDown?.netLine?.show"
          @change="
            (value: any) =>
              patchAxis('xAxisDown', {
                netLine: {
                  ...form.axis.xAxisDown?.netLine,
                  show: !!value,
                },
              })
          "
        >
          网格线
        </ElCheckbox>
      </ElFormItem>
      <ElFormItem label="纵轴">
        <ElSwitch
          :model-value="form.axis.yAxisLeft?.show !== false"
          @change="(value) => patchAxis('yAxisLeft', { show: !!value })"
        />
        <ElCheckbox
          class="ml-3"
          :model-value="!!form.axis.yAxisLeft?.netLine?.show"
          @change="
            (value: any) =>
              patchAxis('yAxisLeft', {
                netLine: {
                  ...form.axis.yAxisLeft?.netLine,
                  show: !!value,
                },
              })
          "
        >
          网格线
        </ElCheckbox>
      </ElFormItem>
    </template>
    <ElFormItem label=" ">
      <ElButton class="mr-2" @click="openAdvanced">高级设置</ElButton>
      <ElPopconfirm title="确定删除这个图表吗？" @confirm="emit('remove')">
        <template #reference>
          <ElButton type="danger" plain>删除图表</ElButton>
        </template>
      </ElPopconfirm>
    </ElFormItem>

    <ElDialog v-model="advancedVisible" title="图表高级设置" width="720px">
      <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
        这里是图表的全部设置项（标题、图例、提示、坐标轴、各系列的样式），结构与原图表设置一致。系列的数据由数据区域生成，改这里的
        data 不生效。
      </div>
      <ElInput
        v-model="advancedText"
        type="textarea"
        :rows="22"
        spellcheck="false"
      />
      <template #footer>
        <ElButton @click="advancedVisible = false">取 消</ElButton>
        <ElButton type="primary" @click="applyAdvanced">确 定</ElButton>
      </template>
    </ElDialog>
  </ElForm>
</template>
