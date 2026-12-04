<script lang="ts" setup>
import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import {
  AJ_EXCEL_CHART_TYPES,
  changeChartType,
  refreshChartOptions,
} from '@vben/plugins/ajreport/runtime';

import {
  Button,
  Checkbox,
  Divider,
  Form,
  FormItem,
  Input,
  message,
  Modal,
  Popconfirm,
  Radio,
  RadioGroup,
  Select,
  SelectOptGroup,
  SelectOption,
  Switch,
  Textarea,
  Tooltip,
} from 'ant-design-vue';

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

/** 输入框 input 事件里的当前文字 */
function inputValue(e: Event) {
  return (e.target as HTMLInputElement).value;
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
    message.error('不是合法的 JSON');
    return;
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    message.error('高级设置必须是 JSON 对象');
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
  <Form
    :colon="false"
    :label-col="{ style: { width: '78px' } }"
    label-align="left"
    class="aj-excel-chart-panel"
  >
    <FormItem label="图表类型">
      <Select :value="options.chartAllType" class="w-full" @change="changeType">
        <SelectOptGroup
          v-for="group in AJ_EXCEL_CHART_TYPES"
          :key="group.type"
          :label="group.name"
        >
          <SelectOption
            v-for="item in group.styles"
            :key="item.style"
            :value="`echarts|${group.type}|${item.style}`"
          >
            {{ item.name }}
          </SelectOption>
        </SelectOptGroup>
      </Select>
    </FormItem>
    <FormItem label="数据区域">
      <Input :value="options.rangeTxt" readonly />
      <Tooltip title="把表格里当前选中的区域设为数据区域" placement="top">
        <Button class="mt-1.5" size="small" @click="emit('useSelection')">
          取当前选区
        </Button>
      </Tooltip>
    </FormItem>
    <!-- 导入的显式系列（seriesRefs）：系列名、分类按各系列的引用，标题行列与方向固定 -->
    <template v-if="!options.seriesRefs">
      <FormItem label="标题行">
        <Switch
          :checked="!!options.rangeRowCheck?.exits"
          @change="(value) => changeTitle('rangeRowCheck', !!value)"
        />
        <span class="text-muted-foreground ml-2 text-xs">首行是系列名</span>
      </FormItem>
      <FormItem label="标题列">
        <Switch
          :checked="!!options.rangeColCheck?.exits"
          @change="(value) => changeTitle('rangeColCheck', !!value)"
        />
        <span class="text-muted-foreground ml-2 text-xs">首列是分类名</span>
      </FormItem>
      <FormItem label="转置">
        <Switch
          :checked="!!options.rangeConfigCheck"
          @change="(value) => update({ rangeConfigCheck: !!value })"
        />
        <span class="text-muted-foreground ml-2 text-xs">按行出系列</span>
      </FormItem>
    </template>
    <FormItem v-if="seriesNames.length > 1" label="系列顺序">
      <div class="w-full">
        <div
          v-for="(name, position) in seriesNames"
          :key="position"
          class="flex items-center leading-[26px]"
        >
          <span class="min-w-0 flex-auto truncate">{{ name }}</span>
          <Button
            type="link"
            size="small"
            :disabled="position === 0"
            @click="moveSeries(position, -1)"
          >
            <IconifyIcon icon="ep:top" />
          </Button>
          <Button
            type="link"
            size="small"
            :disabled="position === seriesNames.length - 1"
            @click="moveSeries(position, 1)"
          >
            <IconifyIcon icon="ep:bottom" />
          </Button>
        </div>
      </div>
    </FormItem>
    <Divider class="!my-2" />
    <FormItem label="标题">
      <Switch
        :checked="!!form.title.show"
        @change="(value) => patch('title', { show: !!value })"
      />
    </FormItem>
    <FormItem v-if="form.title.show" label="标题文字">
      <Input
        v-model:value="titleText"
        @input="(e: Event) => patch('title', { text: inputValue(e) })"
      />
    </FormItem>
    <FormItem v-if="form.title.show" label="副标题">
      <Input
        v-model:value="subtitleText"
        @input="
          (e: Event) =>
            patch('subtitle', { text: inputValue(e), show: !!inputValue(e) })
        "
      />
    </FormItem>
    <FormItem label="图例">
      <Switch
        :checked="form.legend.show !== false"
        @change="(value) => patch('legend', { show: !!value })"
      />
    </FormItem>
    <FormItem v-if="form.legend.show !== false" label="图例位置">
      <Select
        :value="form.legend.position?.value"
        class="w-full"
        @change="
          (value) =>
            patch('legend', { position: { ...form.legend.position, value } })
        "
      >
        <SelectOption
          v-for="item in POSITIONS"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem v-if="form.legend.show !== false" label="图例方向">
      <RadioGroup
        :value="form.legend.position?.direction || 'horizontal'"
        @change="
          (e) =>
            patch('legend', {
              position: { ...form.legend.position, direction: e.target.value },
            })
        "
      >
        <Radio value="horizontal">横排</Radio>
        <Radio value="vertical">竖排</Radio>
      </RadioGroup>
    </FormItem>
    <FormItem label="提示">
      <Switch
        :checked="form.tooltip.show !== false"
        @change="(value) => patch('tooltip', { show: !!value })"
      />
    </FormItem>
    <template v-if="!isPie">
      <FormItem label="横轴">
        <Switch
          :checked="form.axis.xAxisDown?.show !== false"
          @change="(value) => patchAxis('xAxisDown', { show: !!value })"
        />
        <Checkbox
          class="ml-3"
          :checked="!!form.axis.xAxisDown?.netLine?.show"
          @change="
            (e) =>
              patchAxis('xAxisDown', {
                netLine: {
                  ...form.axis.xAxisDown?.netLine,
                  show: !!e.target.checked,
                },
              })
          "
        >
          网格线
        </Checkbox>
      </FormItem>
      <FormItem label="纵轴">
        <Switch
          :checked="form.axis.yAxisLeft?.show !== false"
          @change="(value) => patchAxis('yAxisLeft', { show: !!value })"
        />
        <Checkbox
          class="ml-3"
          :checked="!!form.axis.yAxisLeft?.netLine?.show"
          @change="
            (e) =>
              patchAxis('yAxisLeft', {
                netLine: {
                  ...form.axis.yAxisLeft?.netLine,
                  show: !!e.target.checked,
                },
              })
          "
        >
          网格线
        </Checkbox>
      </FormItem>
    </template>
    <FormItem label=" ">
      <Button class="mr-2" @click="openAdvanced">高级设置</Button>
      <Popconfirm title="确定删除这个图表吗？" @confirm="emit('remove')">
        <Button danger ghost>删除图表</Button>
      </Popconfirm>
    </FormItem>

    <Modal
      v-model:open="advancedVisible"
      title="图表高级设置"
      width="720px"
      cancel-text="取 消"
      ok-text="确 定"
      @ok="applyAdvanced"
    >
      <div class="text-muted-foreground mb-2 text-xs leading-[18px]">
        这里是图表的全部设置项（标题、图例、提示、坐标轴、各系列的样式），结构与原图表设置一致。系列的数据由数据区域生成，改这里的
        data 不生效。
      </div>
      <Textarea v-model:value="advancedText" :rows="22" spellcheck="false" />
    </Modal>
  </Form>
</template>
