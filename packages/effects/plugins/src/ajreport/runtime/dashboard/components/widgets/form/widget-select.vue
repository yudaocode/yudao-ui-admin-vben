<script lang="ts" setup>
import type { AjDashboardGetDataReqVO } from '../../../host/types';
import type { LinkageMessage } from '../../core/linkage/linkage-logic';
import type { LinkageParam } from '../../core/linkage/linkage-state';

import { computed, onMounted, ref, watch } from 'vue';

import { useAjDashboardHost } from '../../../host/context';
import { useWidget, widgetProps } from '../../core/widgets/use-widget';

defineOptions({ name: 'WidgetSelect' });

const props = defineProps(widgetProps);
const {
  optionsSetup,
  optionsData,
  optionsStyle,
  emitLinkage,
  registerLinkageTarget,
  queryEchartsData,
  startRefresh,
  stopRefresh,
} = useWidget(props, { setOptionsData });

const selectValue = ref<any>('');
const options = ref<any>({});
const model = ref('1');
// 单选按钮组、下拉框按宿主的组件库显示（host.ui.widgets.Select）：本组件算好选项、样式，处理选中后的联动
const SelectView = useAjDashboardHost().ui.widgets.Select;

const styleObj = computed(() => ({
  position: props.ispreview ? 'absolute' : 'static',
  width: `${optionsStyle.value.width}px`,
  height: `${optionsStyle.value.height}px`,
  left: `${optionsStyle.value.left}px`,
  top: `${optionsStyle.value.top}px`,
  background: optionsSetup.value.select_background,
  color: optionsSetup.value.select_color,
}));

const placeholder = computed(() => optionsSetup.value.select_text);

/** 清空时发给联动目标的空值（下拉框发送的键为 label、value） */
const EMPTY_LINKAGE_MESSAGE = { label: '', value: '' };

/** 选中后向联动目标发送所选的选项；清空时发送空值，下游（含收条件的按钮）同步清掉 */
const change = (val: unknown, item: LinkageMessage) => {
  const cleared = val === undefined || val === null || val === '';
  emitLinkage(cleared ? EMPTY_LINKAGE_MESSAGE : item); // 联动-源组件逻辑
};

/** 选项列表：静态数据、数据集返回的数组（或按键存的对象）都按值取 */
const optionList = computed<any[]>(() => Object.values(options.value || {}));

/** 展示方式：配置 model 为 '2' 时是单选按钮组，否则是下拉框（源 AnjiSelect） */
const viewMode = computed(() => (model.value === '2' ? 'radio' : 'select'));

/**
 * 交给界面的选项：单选按钮保留原值；下拉框的值转成字符串（源 AnjiSelect 按 `${item.value}` 作选项值），
 * 选中后再按 looseEqualsSelected 找回原选项
 */
const viewOptions = computed(() =>
  optionList.value.map((item: any) => ({
    label: item.label,
    value: viewMode.value === 'radio' ? item.value : `${item.value}`,
  })),
);

/** 界面上的选中值：下拉框同源 AnjiSelect 显示成字符串，空值为 '' */
const viewValue = computed({
  get: () => {
    if (viewMode.value === 'radio') return selectValue.value;
    return selectValue.value == null ? '' : `${selectValue.value}`;
  },
  set: (value) => {
    selectValue.value = value;
  },
});

/**
 * 选项值与选中值按 `==` 的规则比较：选中值是选项 value 的字符串（清空时为 undefined），
 * 选项值来自数据，可能是数字。与原 `item[props.option] == value` 对原始类型的结果相同（源 AnjiSelect）
 */
const looseEqualsSelected = (optionValue: unknown, value: unknown) => {
  if (value === null || value === undefined || value === '')
    return optionValue === null || optionValue === undefined;
  if (typeof optionValue === 'string') return optionValue === value;
  return (
    optionValue !== null &&
    optionValue !== undefined &&
    Number(optionValue) === Number(value)
  );
};

/** 界面选中（含清空）：找回原选项，向联动目标发送 */
const handleViewChange = (value: unknown) => {
  const item =
    viewMode.value === 'radio'
      ? optionList.value.find((option: any) => option.value === value)
      : optionList.value.find((option: any) =>
          looseEqualsSelected(option.value, value),
        );
  change(value, item);
};

// 联动收到的取数参数，只保存在本组件运行时：不写回 props，避免触发配置 watch 再取一次数；
// 之后配置变化、定时刷新取数时继续叠加最新的联动条件
const linkageContextData: Record<string, any> = {};

/** 取数参数：配置的 dynamicData，contextData 叠加联动收到的值（只覆盖已有的键） */
const getDynamicData = () => {
  const dynamicData = optionsData.value.dynamicData;
  if (!dynamicData) return dynamicData;
  const contextData = { ...dynamicData.contextData };
  Object.keys(linkageContextData).forEach((key) => {
    if (key in contextData) {
      contextData[key] = linkageContextData[key];
    }
  });
  return { ...dynamicData, contextData };
};

/** 联动目标：按源组件传来的参数重新取选项，并清空已选的值 */
function setOptionsData(e: LinkageMessage, paramsConfig: LinkageParam[]) {
  const data = optionsData.value;
  if (data.dataType === 'staticData') return;
  if (e && paramsConfig) {
    paramsConfig.forEach((conf) => {
      if (conf.targetKey) {
        linkageContextData[conf.targetKey] = e[conf.originKey];
      }
    });
  }
  stopRefresh();
  // 选项换了，原来选中的值不再有效；之前有选中值时同时通知下游清空
  const hadValue = selectValue.value !== '' && selectValue.value != null;
  selectValue.value = '';
  if (hadValue) {
    emitLinkage(EMPTY_LINKAGE_MESSAGE);
  }
  dynamicDataFn(getDynamicData(), data.refreshTime);
}

/** 按配置取默认值、展示方式和选项 */
const setOptions = () => {
  selectValue.value = optionsSetup.value.defaultValue;
  model.value = optionsSetup.value.model;
  if (optionsData.value.dataType === 'staticData') {
    options.value = optionsData.value.staticData;
  } else {
    dynamicDataFn(getDynamicData(), optionsData.value.refreshTime);
  }
};

/** 动态数据：预览时立即取一次并按刷新时间定时刷新，设计器里只取一次 */
const dynamicDataFn = (
  val: AjDashboardGetDataReqVO | undefined,
  refreshTime: number,
) => {
  if (!val) return;
  void getEchartData(val);
  if (props.ispreview) {
    startRefresh(() => getEchartData(val), refreshTime);
  }
};

const getEchartData = async (val: AjDashboardGetDataReqVO) => {
  options.value = await queryEchartsData(val);
};

watch(
  () => props.value,
  () => setOptions(),
  { deep: true },
);

onMounted(() => {
  setOptions();
  registerLinkageTarget(); // 联动-目标组件逻辑
});
</script>
<template>
  <component
    :is="SelectView"
    v-model="viewValue"
    :mode="viewMode"
    :options="viewOptions"
    :placeholder="placeholder"
    :select-style="styleObj"
    @change="handleViewChange"
  />
</template>
