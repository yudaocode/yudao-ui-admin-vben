<!--
 * @Author: lide1202@hotmail.com
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   lide1202@hotmail.com
 * @Last Modified time: 2021-3-13 11:04:24
 !-->
<script lang="ts" setup>
import type { LinkageMessage } from '../../core/linkage/linkage-logic';
import type { LinkageParam } from '../../core/linkage/linkage-state';

import { computed, onMounted, reactive } from 'vue';

import { useAjDashboardHost } from '../../../host/context';
import { useMessage } from '../../../shims/message';
import { useWidget, widgetProps } from '../../core/widgets/use-widget';

defineOptions({ name: 'WidgetButton' });

const props = defineProps(widgetProps);
const { emitLinkage, registerLinkageTarget, objToOne } = useWidget(props, {
  setOptionsData,
  setFormData,
});
const message = useMessage();
// 按钮按宿主的组件库显示（host.ui.widgets.Button）：本组件算好样式、处理点击后的联动
const ButtonView = useAjDashboardHost().ui.widgets.Button;

const formData = reactive<Record<string, any>>({}); // 要提交的参数表单

const transStyle = computed(() => objToOne(props.value));
const styleColor = computed(() => ({
  position: props.ispreview ? 'relative' : 'static',
  color: transStyle.value.color,
  text: transStyle.value.text || '按钮',
  width: `${transStyle.value.width}px`,
  height: `${transStyle.value.height}px`,
  left: `${transStyle.value.left}px`,
  top: `${transStyle.value.top}px`,
  right: `${transStyle.value.right}px`,
  borderRadius: transStyle.value.isBorderRadius
    ? `${transStyle.value.borderRadius}px`
    : '0px',
  'text-align': transStyle.value.textAlign,
  'font-weight': transStyle.value.fontWeight || '600',
  'font-size': `${transStyle.value.fontSize}px`,
  'letter-spacing': `${transStyle.value.letterSpacing}em`,
  'background-color':
    transStyle.value.backgroundColor || 'rgba(115,170,229,.5)',
  // 未配置（undefined）与 false 一样显示
  display: transStyle.value.hideLayer ? 'none' : 'block',
}));

/** 被配成联动目标时，登记要提交的参数（初始为空，即必填）；没选按钮参数的映射行不登记 */
function setFormData(paramConfig: LinkageParam[]) {
  paramConfig.forEach((item) => {
    if (item.targetKey) {
      formData[item.targetKey] = '';
    }
  });
}

/** 条件是否缺失：null、undefined、空串算缺失，0、false 是有效值 */
const isMissing = (value: unknown) =>
  value === null || value === undefined || value === '';

/** 点击：参数都填了才向联动目标发送整个表单 */
const click = () => {
  if (Object.keys(formData).some((key) => isMissing(formData[key]))) {
    message.error('请填写所有必填字段');
    return;
  }
  // 发送当前表单的副本；目标按各自的参数映射（按钮参数 → 目标参数）取值
  emitLinkage({ ...formData }); // 联动-源组件逻辑
};

/**
 * 联动目标：把源组件传来的值记到表单里（按钮参数）。只存在本组件，不写回 props；
 * 源组件清空时传来空值或 undefined，表单同步清空，点击时拦住
 */
function setOptionsData(e: LinkageMessage, paramsConfig: LinkageParam[]) {
  paramsConfig.forEach((conf) => {
    if (conf.targetKey) {
      formData[conf.targetKey] = e ? e[conf.originKey] : undefined;
    }
  });
  // 这里，button按钮是要通过【按钮】联动触发其他组件，本身没有要展示的动态数据，所以无需执行 dynamicDataFn
}

onMounted(() => {
  registerLinkageTarget(); // 联动-目标组件逻辑
});
</script>

<template>
  <div class="button">
    <component
      :is="ButtonView"
      :text="styleColor.text"
      :button-style="{
        position: styleColor.position,
        width: styleColor.width,
        height: styleColor.height,
        left: styleColor.left,
        right: styleColor.right,
        top: styleColor.top,
        color: styleColor.color,
        borderRadius: styleColor.borderRadius,
        'text-align': styleColor['text-align'],
        'font-weight': styleColor['font-weight'],
        'font-size': styleColor['font-size'],
        'letter-spacing': styleColor['letter-spacing'],
        'background-color': styleColor['background-color'],
        display: styleColor.display,
      }"
      @click="click"
    />
  </div>
</template>
