<script lang="ts" setup>
import type { ShortcutsType } from './types';

import { computed, onMounted, reactive, ref, watch } from 'vue';

import {
  Button,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  RadioButton,
  RadioGroup,
  Select,
  Tabs,
} from 'ant-design-vue';

defineOptions({ name: 'CronTab' });

const props = withDefaults(
  defineProps<{
    modelValue?: string; // Cron 表达式，为空时输入框显示占位
    shortcuts?: ShortcutsType[]; // 追加在内置预设之后的快捷选项
  }>(),
  {
    modelValue: '',
    shortcuts: () => [],
  },
);

const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const defaultValue = ref('');
const dialogVisible = ref(false);

/** 秒到年的生成器状态：range / loop 为数字，appoint 为原样片段 */
interface CronItem {
  type: string; // -1 忽略，0 任意值，1 范围，2 间隔，3 指定，4 最后一天，5 不指定
  range: { start: number; end: number };
  loop: { start: number; end: number }; // start 为起点，end 为间隔
  appoint: string[];
}

/** 周的生成器状态：星期为 1-7 的字符串（1 为周日） */
interface CronWeekItem {
  type: string;
  range: { start: string; end: string };
  loop: { start: number; end: string }; // start 为第几周（1-5），end 为星期几
  last: string;
  appoint: string[];
}

const currentYear = new Date().getFullYear();
const MAX_YEAR = currentYear + 100; // Quartz 可触发的最大年份

/** 新建秒到年的生成器状态：每次调用返回新对象，多实例互不共享 */
function createItem(
  rangeStart: number,
  loopStart: number,
  type = '0',
): CronItem {
  return {
    type,
    range: { start: rangeStart, end: rangeStart + 1 },
    loop: { start: loopStart, end: 1 },
    appoint: [],
  };
}

/** 新建周的生成器状态 */
function createWeekItem(): CronWeekItem {
  return {
    type: '5',
    range: { start: '2', end: '3' },
    loop: { start: 1, end: '2' },
    last: '2',
    appoint: [],
  };
}

const cronValue = reactive({
  second: createItem(1, 0),
  minute: createItem(1, 0),
  hour: createItem(1, 0),
  day: createItem(1, 1),
  month: createItem(1, 1),
  week: createWeekItem(),
  year: createItem(currentYear, currentYear, '-1'),
}); // 各时间单位的生成器状态

const data = {
  second: [
    '0',
    '5',
    '10',
    '15',
    '20',
    '25',
    '30',
    '35',
    '40',
    '45',
    '50',
    '55',
    '59',
  ],
  minute: [
    '0',
    '5',
    '10',
    '15',
    '20',
    '25',
    '30',
    '35',
    '40',
    '45',
    '50',
    '55',
    '59',
  ],
  hour: [
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    '11',
    '12',
    '13',
    '14',
    '15',
    '16',
    '17',
    '18',
    '19',
    '20',
    '21',
    '22',
    '23',
  ],
  day: [
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    '11',
    '12',
    '13',
    '14',
    '15',
    '16',
    '17',
    '18',
    '19',
    '20',
    '21',
    '22',
    '23',
    '24',
    '25',
    '26',
    '27',
    '28',
    '29',
    '30',
    '31',
  ],
  month: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
  week: [
    {
      value: '1',
      label: '周日',
    },
    {
      value: '2',
      label: '周一',
    },
    {
      value: '3',
      label: '周二',
    },
    {
      value: '4',
      label: '周三',
    },
    {
      value: '5',
      label: '周四',
    },
    {
      value: '6',
      label: '周五',
    },
    {
      value: '7',
      label: '周六',
    },
  ],
  year: Array.from({ length: 11 }, (_, i) => String(currentYear + i)),
}; // 各时间单位的可选值；与解析出的「指定」片段同为字符串，回显时能匹配

const value_second = computed(() => {
  const v = cronValue.second;
  switch (v.type) {
    case '0': {
      return '*';
    }
    case '1': {
      return `${v.range.start}-${v.range.end}`;
    }
    case '2': {
      return `${v.loop.start}/${v.loop.end}`;
    }
    case '3': {
      return v.appoint.length > 0 ? v.appoint.join(',') : '*';
    }
    default: {
      return '*';
    }
  }
});

const value_minute = computed(() => {
  const v = cronValue.minute;
  switch (v.type) {
    case '0': {
      return '*';
    }
    case '1': {
      return `${v.range.start}-${v.range.end}`;
    }
    case '2': {
      return `${v.loop.start}/${v.loop.end}`;
    }
    case '3': {
      return v.appoint.length > 0 ? v.appoint.join(',') : '*';
    }
    default: {
      return '*';
    }
  }
});

const value_hour = computed(() => {
  const v = cronValue.hour;
  switch (v.type) {
    case '0': {
      return '*';
    }
    case '1': {
      return `${v.range.start}-${v.range.end}`;
    }
    case '2': {
      return `${v.loop.start}/${v.loop.end}`;
    }
    case '3': {
      return v.appoint.length > 0 ? v.appoint.join(',') : '*';
    }
    default: {
      return '*';
    }
  }
});

const value_day = computed(() => {
  const v = cronValue.day;
  switch (v.type) {
    case '0': {
      return '*';
    }
    case '1': {
      return `${v.range.start}-${v.range.end}`;
    }
    case '2': {
      return `${v.loop.start}/${v.loop.end}`;
    }
    case '3': {
      return v.appoint.length > 0 ? v.appoint.join(',') : '*';
    }
    case '4': {
      return 'L';
    }
    case '5': {
      return '?';
    }
    default: {
      return '*';
    }
  }
});

const value_month = computed(() => {
  const v = cronValue.month;
  switch (v.type) {
    case '0': {
      return '*';
    }
    case '1': {
      return `${v.range.start}-${v.range.end}`;
    }
    case '2': {
      return `${v.loop.start}/${v.loop.end}`;
    }
    case '3': {
      return v.appoint.length > 0 ? v.appoint.join(',') : '*';
    }
    default: {
      return '*';
    }
  }
});

const value_week = computed(() => {
  const v = cronValue.week;
  switch (v.type) {
    case '0': {
      return '*';
    }
    case '1': {
      return `${v.range.start}-${v.range.end}`;
    }
    case '2': {
      return `${v.loop.end}#${v.loop.start}`;
    }
    case '3': {
      return v.appoint.length > 0 ? v.appoint.join(',') : '*';
    }
    case '4': {
      return `${v.last}L`;
    }
    case '5': {
      return '?';
    }
    default: {
      return '*';
    }
  }
});

const value_year = computed(() => {
  const v = cronValue.year;
  switch (v.type) {
    case '-1': {
      return '';
    }
    case '0': {
      return '*';
    }
    case '1': {
      return `${v.range.start}-${v.range.end}`;
    }
    case '2': {
      return `${v.loop.start}/${v.loop.end}`;
    }
    case '3': {
      return v.appoint.length > 0 ? v.appoint.join(',') : '';
    }
    default: {
      return '';
    }
  }
});

watch(
  () => cronValue.week.type,
  (val: string) => {
    if (val !== '5') {
      cronValue.day.type = '5';
    }
  },
);

watch(
  () => cronValue.day.type,
  (val: string) => {
    if (val !== '5') {
      cronValue.week.type = '5';
    }
  },
);

watch(
  () => props.modelValue,
  () => {
    defaultValue.value = props.modelValue;
  },
);

const GENERATOR_VALUE = null as unknown as string; // 生成器下拉固定为空值：antd 的 undefined 表示非受控，会显示上次选中项，运行时须传 null；其类型声明不含 null，在此收口
const RANGE_REGEXP = /^\d+-\d+$/; // 数字范围，如 1-5
const LOOP_REGEXP = /^\d+\/\d+$/; // 起点和间隔，如 0/5

/** 选择生成器：自定义打开弹窗，其余预设直接回填表达式；下拉值固定为 null，始终显示占位，重复选择同一项也会触发 */
function handleSelect(value: unknown) {
  if (value === 'custom') {
    open();
    return;
  }
  defaultValue.value = String(value ?? '');
  emit('update:modelValue', defaultValue.value);
}

/** 数值框适配：组件库清空时回传 null / undefined，此时保留原值，核心状态始终为数字 */
function numberModel<K extends string>(target: Record<K, number>, key: K) {
  return {
    value: target[key],
    'onUpdate:value': (value: unknown) => {
      if (typeof value === 'number') {
        target[key] = value;
      }
    },
  };
}

/** 「指定」的可选值：生成器之外的原样片段（如 L-3、15W、JAN）追加在后，回显与确认都保持原文 */
function appointOptions(options: string[], appoint: string[]) {
  return [...options, ...appoint.filter((item) => !options.includes(item))];
}

const weekAppointOptions = computed(() => [
  ...data.week,
  ...cronValue.week.appoint
    .filter((item) => !data.week.some((option) => option.value === item))
    .map((item) => ({ label: item, value: item })),
]); // 周「指定」的可选值，规则同 appointOptions

/** 打开生成器弹窗 */
function open() {
  set();
  dialogVisible.value = true;
}

/**
 * 解析秒、分、时、日、月、年的数值写法
 *
 * 生成器表示不了的写法（星号间隔、1-5/2、15W、L-3、JAN 等）及超出数值框范围的值原样放进「指定」，确认时照原文输出
 */
function parseField(
  item: CronItem,
  value: string,
  min: number,
  max: number,
  loopMax = max,
) {
  const [start = -1, end = -1] = value.split(/[-/]/).map(Number);
  const startInRange = start >= min && start <= max;
  if (value === '*') {
    item.type = '0';
  } else if (
    RANGE_REGEXP.test(value) &&
    startInRange &&
    end >= min &&
    end <= max
  ) {
    item.type = '1';
    item.range.start = start;
    item.range.end = end;
  } else if (LOOP_REGEXP.test(value) && startInRange && end <= loopMax) {
    item.type = '2';
    item.loop.start = start;
    item.loop.end = end;
  } else {
    item.type = '3';
    item.appoint = value.split(',');
  }
}

/** 按当前表达式回显生成器 */
function set() {
  defaultValue.value = props.modelValue;
  let arr = (props.modelValue || '* * * * * ?').trim().split(/\s+/);
  // 简单检查
  if (arr.length < 6) {
    message.warning('cron表达式错误，已转换为默认表达式');
    arr = '* * * * * ?'.split(' ');
  }
  const [second, minute, hour, day, month, week, year] = arr as [
    string,
    string,
    string,
    string,
    string,
    string,
    string?,
  ];
  parseField(cronValue.second, second, 0, 59);
  parseField(cronValue.minute, minute, 0, 59);
  parseField(cronValue.hour, hour, 0, 23);
  // 日：L 为本月最后一天，? 为不指定
  if (day === 'L') {
    cronValue.day.type = '4';
  } else if (day === '?') {
    cronValue.day.type = '5';
  } else {
    parseField(cronValue.day, day, 1, 31);
  }
  parseField(cronValue.month, month, 1, 12);
  // 周：1-7 对应周日到周六；单独的 L（Quartz 视为周六）等其它写法放进「指定」
  if (week === '*') {
    cronValue.week.type = '0';
  } else if (week === '?') {
    cronValue.week.type = '5';
  } else if (/^[1-7]-[1-7]$/.test(week)) {
    const [start, end] = week.split('-') as [string, string];
    cronValue.week.type = '1';
    cronValue.week.range.start = start;
    cronValue.week.range.end = end;
  } else if (/^[1-7]#[1-5]$/.test(week)) {
    const [weekday, nth] = week.split('#') as [string, string];
    cronValue.week.type = '2';
    cronValue.week.loop.start = Number(nth);
    cronValue.week.loop.end = weekday;
  } else if (/^[1-7]L$/.test(week)) {
    cronValue.week.type = '4';
    cronValue.week.last = week.slice(0, -1);
  } else {
    cronValue.week.type = '3';
    cronValue.week.appoint = week.split(',');
  }
  // 年：省略时为忽略
  if (year) {
    parseField(cronValue.year, year, 1970, MAX_YEAR, Number.POSITIVE_INFINITY);
  } else {
    cronValue.year.type = '-1';
  }
}

/** 拼接 cron 表达式并回传 */
function submit() {
  const year = value_year.value ? ` ${value_year.value}` : '';
  defaultValue.value = `${value_second.value} ${value_minute.value} ${
    value_hour.value
  } ${value_day.value} ${value_month.value} ${value_week.value}${year}`;
  emit('update:modelValue', defaultValue.value);
  dialogVisible.value = false;
}

/** 手输表达式：直接使用事件带出的值（部分组件库为 number），统一转为字符串回传 */
function inputChange(value?: null | number | string) {
  emit('update:modelValue', String(value ?? ''));
}

/** 初始化 */
onMounted(() => {
  defaultValue.value = props.modelValue;
});
</script>

<template>
  <Input
    v-model:value="defaultValue"
    class="input-with-select"
    v-bind="$attrs"
    @update:value="inputChange"
  >
    <template #addonAfter>
      <Select
        :value="GENERATOR_VALUE"
        placeholder="生成器"
        class="w-36"
        @select="handleSelect"
      >
        <Select.Option value="0 * * * * ?">每分钟</Select.Option>
        <Select.Option value="0 0 * * * ?">每小时</Select.Option>
        <Select.Option value="0 0 0 * * ?">每天零点</Select.Option>
        <Select.Option value="0 0 0 1 * ?">每月一号零点</Select.Option>
        <Select.Option value="0 0 0 L * ?">每月最后一天零点</Select.Option>
        <Select.Option value="0 0 0 ? * 1">每周星期日零点</Select.Option>
        <Select.Option
          v-for="(item, index) in shortcuts"
          :key="index"
          :value="item.value"
        >
          {{ item.text }}
        </Select.Option>
        <Select.Option value="custom">自定义</Select.Option>
      </Select>
    </template>
  </Input>

  <Modal
    v-model:open="dialogVisible"
    :width="720"
    destroy-on-close
    title="cron规则生成器"
  >
    <div class="sc-cron">
      <Tabs>
        <Tabs.TabPane key="second">
          <template #tab>
            <div class="sc-cron-num">
              <h2>秒</h2>
              <h4>{{ value_second }}</h4>
            </div>
          </template>
          <Form>
            <Form.Item label="类型">
              <RadioGroup v-model:value="cronValue.second.type">
                <RadioButton value="0">任意值</RadioButton>
                <RadioButton value="1">范围</RadioButton>
                <RadioButton value="2">间隔</RadioButton>
                <RadioButton value="3">指定</RadioButton>
              </RadioGroup>
            </Form.Item>
            <Form.Item v-if="cronValue.second.type === '1'" label="范围">
              <InputNumber
                v-bind="numberModel(cronValue.second.range, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <InputNumber
                v-bind="numberModel(cronValue.second.range, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
            </Form.Item>
            <Form.Item v-if="cronValue.second.type === '2'" label="间隔">
              <InputNumber
                v-bind="numberModel(cronValue.second.loop, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              秒开始，每
              <InputNumber
                v-bind="numberModel(cronValue.second.loop, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              秒执行一次
            </Form.Item>
            <Form.Item v-if="cronValue.second.type === '3'" label="指定">
              <Select
                v-model:value="cronValue.second.appoint"
                mode="multiple"
                style="width: 100%"
              >
                <Select.Option
                  v-for="(item, index) in appointOptions(
                    data.second,
                    cronValue.second.appoint,
                  )"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </Select>
            </Form.Item>
          </Form>
        </Tabs.TabPane>

        <Tabs.TabPane key="minute">
          <template #tab>
            <div class="sc-cron-num">
              <h2>分钟</h2>
              <h4>{{ value_minute }}</h4>
            </div>
          </template>
          <Form>
            <Form.Item label="类型">
              <RadioGroup v-model:value="cronValue.minute.type">
                <RadioButton value="0">任意值</RadioButton>
                <RadioButton value="1">范围</RadioButton>
                <RadioButton value="2">间隔</RadioButton>
                <RadioButton value="3">指定</RadioButton>
              </RadioGroup>
            </Form.Item>
            <Form.Item v-if="cronValue.minute.type === '1'" label="范围">
              <InputNumber
                v-bind="numberModel(cronValue.minute.range, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <InputNumber
                v-bind="numberModel(cronValue.minute.range, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
            </Form.Item>
            <Form.Item v-if="cronValue.minute.type === '2'" label="间隔">
              <InputNumber
                v-bind="numberModel(cronValue.minute.loop, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              分钟开始，每
              <InputNumber
                v-bind="numberModel(cronValue.minute.loop, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              分钟执行一次
            </Form.Item>
            <Form.Item v-if="cronValue.minute.type === '3'" label="指定">
              <Select
                v-model:value="cronValue.minute.appoint"
                mode="multiple"
                style="width: 100%"
              >
                <Select.Option
                  v-for="(item, index) in appointOptions(
                    data.minute,
                    cronValue.minute.appoint,
                  )"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </Select>
            </Form.Item>
          </Form>
        </Tabs.TabPane>

        <Tabs.TabPane key="hour">
          <template #tab>
            <div class="sc-cron-num">
              <h2>小时</h2>
              <h4>{{ value_hour }}</h4>
            </div>
          </template>
          <Form>
            <Form.Item label="类型">
              <RadioGroup v-model:value="cronValue.hour.type">
                <RadioButton value="0">任意值</RadioButton>
                <RadioButton value="1">范围</RadioButton>
                <RadioButton value="2">间隔</RadioButton>
                <RadioButton value="3">指定</RadioButton>
              </RadioGroup>
            </Form.Item>
            <Form.Item v-if="cronValue.hour.type === '1'" label="范围">
              <InputNumber
                v-bind="numberModel(cronValue.hour.range, 'start')"
                :max="23"
                :min="0"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <InputNumber
                v-bind="numberModel(cronValue.hour.range, 'end')"
                :max="23"
                :min="0"
                controls-position="right"
              />
            </Form.Item>
            <Form.Item v-if="cronValue.hour.type === '2'" label="间隔">
              <InputNumber
                v-bind="numberModel(cronValue.hour.loop, 'start')"
                :max="23"
                :min="0"
                controls-position="right"
              />
              小时开始，每
              <InputNumber
                v-bind="numberModel(cronValue.hour.loop, 'end')"
                :max="23"
                :min="0"
                controls-position="right"
              />
              小时执行一次
            </Form.Item>
            <Form.Item v-if="cronValue.hour.type === '3'" label="指定">
              <Select
                v-model:value="cronValue.hour.appoint"
                mode="multiple"
                style="width: 100%"
              >
                <Select.Option
                  v-for="(item, index) in appointOptions(
                    data.hour,
                    cronValue.hour.appoint,
                  )"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </Select>
            </Form.Item>
          </Form>
        </Tabs.TabPane>

        <Tabs.TabPane key="day">
          <template #tab>
            <div class="sc-cron-num">
              <h2>日</h2>
              <h4>{{ value_day }}</h4>
            </div>
          </template>
          <Form>
            <Form.Item label="类型">
              <RadioGroup v-model:value="cronValue.day.type">
                <RadioButton value="0">任意值</RadioButton>
                <RadioButton value="1">范围</RadioButton>
                <RadioButton value="2">间隔</RadioButton>
                <RadioButton value="3">指定</RadioButton>
                <RadioButton value="4">本月最后一天</RadioButton>
                <RadioButton value="5">不指定</RadioButton>
              </RadioGroup>
            </Form.Item>
            <Form.Item v-if="cronValue.day.type === '1'" label="范围">
              <InputNumber
                v-bind="numberModel(cronValue.day.range, 'start')"
                :max="31"
                :min="1"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <InputNumber
                v-bind="numberModel(cronValue.day.range, 'end')"
                :max="31"
                :min="1"
                controls-position="right"
              />
            </Form.Item>
            <Form.Item v-if="cronValue.day.type === '2'" label="间隔">
              <InputNumber
                v-bind="numberModel(cronValue.day.loop, 'start')"
                :max="31"
                :min="1"
                controls-position="right"
              />
              号开始，每
              <InputNumber
                v-bind="numberModel(cronValue.day.loop, 'end')"
                :max="31"
                :min="0"
                controls-position="right"
              />
              天执行一次
            </Form.Item>
            <Form.Item v-if="cronValue.day.type === '3'" label="指定">
              <Select
                v-model:value="cronValue.day.appoint"
                mode="multiple"
                style="width: 100%"
              >
                <Select.Option
                  v-for="(item, index) in appointOptions(
                    data.day,
                    cronValue.day.appoint,
                  )"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </Select>
            </Form.Item>
          </Form>
        </Tabs.TabPane>

        <Tabs.TabPane key="month">
          <template #tab>
            <div class="sc-cron-num">
              <h2>月</h2>
              <h4>{{ value_month }}</h4>
            </div>
          </template>
          <Form>
            <Form.Item label="类型">
              <RadioGroup v-model:value="cronValue.month.type">
                <RadioButton value="0">任意值</RadioButton>
                <RadioButton value="1">范围</RadioButton>
                <RadioButton value="2">间隔</RadioButton>
                <RadioButton value="3">指定</RadioButton>
              </RadioGroup>
            </Form.Item>
            <Form.Item v-if="cronValue.month.type === '1'" label="范围">
              <InputNumber
                v-bind="numberModel(cronValue.month.range, 'start')"
                :max="12"
                :min="1"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <InputNumber
                v-bind="numberModel(cronValue.month.range, 'end')"
                :max="12"
                :min="1"
                controls-position="right"
              />
            </Form.Item>
            <Form.Item v-if="cronValue.month.type === '2'" label="间隔">
              <InputNumber
                v-bind="numberModel(cronValue.month.loop, 'start')"
                :max="12"
                :min="1"
                controls-position="right"
              />
              月开始，每
              <InputNumber
                v-bind="numberModel(cronValue.month.loop, 'end')"
                :max="12"
                :min="0"
                controls-position="right"
              />
              月执行一次
            </Form.Item>
            <Form.Item v-if="cronValue.month.type === '3'" label="指定">
              <Select
                v-model:value="cronValue.month.appoint"
                mode="multiple"
                style="width: 100%"
              >
                <Select.Option
                  v-for="(item, index) in appointOptions(
                    data.month,
                    cronValue.month.appoint,
                  )"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </Select>
            </Form.Item>
          </Form>
        </Tabs.TabPane>

        <Tabs.TabPane key="week">
          <template #tab>
            <div class="sc-cron-num">
              <h2>周</h2>
              <h4>{{ value_week }}</h4>
            </div>
          </template>
          <Form>
            <Form.Item label="类型">
              <RadioGroup v-model:value="cronValue.week.type">
                <RadioButton value="0">任意值</RadioButton>
                <RadioButton value="1">范围</RadioButton>
                <RadioButton value="2">间隔</RadioButton>
                <RadioButton value="3">指定</RadioButton>
                <RadioButton value="4">本月最后一周</RadioButton>
                <RadioButton value="5">不指定</RadioButton>
              </RadioGroup>
            </Form.Item>
            <Form.Item v-if="cronValue.week.type === '1'" label="范围">
              <Select v-model:value="cronValue.week.range.start">
                <Select.Option
                  v-for="(item, index) in data.week"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                />
              </Select>
              <span style="padding: 0 15px">-</span>
              <Select v-model:value="cronValue.week.range.end">
                <Select.Option
                  v-for="(item, index) in data.week"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                />
              </Select>
            </Form.Item>
            <Form.Item v-if="cronValue.week.type === '2'" label="间隔">
              第
              <InputNumber
                v-bind="numberModel(cronValue.week.loop, 'start')"
                :max="5"
                :min="1"
                controls-position="right"
              />
              周的星期
              <Select v-model:value="cronValue.week.loop.end">
                <Select.Option
                  v-for="(item, index) in data.week"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                />
              </Select>
              执行一次
            </Form.Item>
            <Form.Item v-if="cronValue.week.type === '3'" label="指定">
              <Select
                v-model:value="cronValue.week.appoint"
                mode="multiple"
                style="width: 100%"
              >
                <Select.Option
                  v-for="(item, index) in weekAppointOptions"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                />
              </Select>
            </Form.Item>
            <Form.Item v-if="cronValue.week.type === '4'" label="最后一周">
              <Select v-model:value="cronValue.week.last">
                <Select.Option
                  v-for="(item, index) in data.week"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                />
              </Select>
            </Form.Item>
          </Form>
        </Tabs.TabPane>

        <Tabs.TabPane key="year">
          <template #tab>
            <div class="sc-cron-num">
              <h2>年</h2>
              <h4>{{ value_year }}</h4>
            </div>
          </template>
          <Form>
            <Form.Item label="类型">
              <RadioGroup v-model:value="cronValue.year.type">
                <RadioButton value="-1">忽略</RadioButton>
                <RadioButton value="0">任意值</RadioButton>
                <RadioButton value="1">范围</RadioButton>
                <RadioButton value="2">间隔</RadioButton>
                <RadioButton value="3">指定</RadioButton>
              </RadioGroup>
            </Form.Item>
            <Form.Item v-if="cronValue.year.type === '1'" label="范围">
              <InputNumber
                v-bind="numberModel(cronValue.year.range, 'start')"
                :max="MAX_YEAR"
                :min="1970"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <InputNumber
                v-bind="numberModel(cronValue.year.range, 'end')"
                :max="MAX_YEAR"
                :min="1970"
                controls-position="right"
              />
            </Form.Item>
            <Form.Item v-if="cronValue.year.type === '2'" label="间隔">
              <InputNumber
                v-bind="numberModel(cronValue.year.loop, 'start')"
                :max="MAX_YEAR"
                :min="1970"
                controls-position="right"
              />
              年开始，每
              <InputNumber
                v-bind="numberModel(cronValue.year.loop, 'end')"
                :min="0"
                controls-position="right"
              />
              年执行一次
            </Form.Item>
            <Form.Item v-if="cronValue.year.type === '3'" label="指定">
              <Select
                v-model:value="cronValue.year.appoint"
                mode="multiple"
                style="width: 100%"
              >
                <Select.Option
                  v-for="(item, index) in appointOptions(
                    data.year,
                    cronValue.year.appoint,
                  )"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </Select>
            </Form.Item>
          </Form>
        </Tabs.TabPane>
      </Tabs>
    </div>

    <template #footer>
      <Button @click="dialogVisible = false">取 消</Button>
      <Button type="primary" @click="submit()">确 认</Button>
    </template>
  </Modal>
</template>

<style scoped>
.sc-cron :deep(.ant-tabs-tab) {
  height: auto;
  padding: 0 7px;
  line-height: 1;
  vertical-align: bottom;
}

.sc-cron-num {
  width: 100%;
  margin-bottom: 15px;
  text-align: center;
}

.sc-cron-num h2 {
  margin-bottom: 15px;
  font-size: 12px;
  font-weight: normal;
}

.sc-cron-num h4 {
  display: block;
  width: 100%;
  height: 32px;
  padding: 0 15px;
  font-size: 12px;
  line-height: 30px;
  background: hsl(var(--primary) / 10%);
  border-radius: 4px;
}

.sc-cron :deep(.ant-tabs-tab.ant-tabs-tab-active) .sc-cron-num h4 {
  color: #fff;
  background: hsl(var(--primary));
}

[data-theme='dark'] .sc-cron-num h4 {
  background: hsl(var(--white));
}

.input-with-select .ant-input-group-addon {
  background-color: hsl(var(--muted));
}
</style>
