<!--
  大屏设计器的右侧配置面板：「配置」「数据」「坐标」三个页签，各放一份配置项编辑器（setting/dynamic-form.vue）。
  选中的组件、各页签的配置项由运行时的 designer/index.vue 给出，编辑结果按页签作为 changed 事件发回，由它写回组件。
  外层 ConfigProvider 用设计器的深色主题（../theme.ts），页签的深色样式见 ../designer.scss 的 .aj-designer-card-tabs。
-->
<script lang="ts" setup>
import type { PropType } from 'vue';

import { isEmpty } from '@vben/plugins/ajreport/dashboard/designer-shared';

import { ConfigProvider, Tabs } from 'ant-design-vue';

import { dashboardDesignerTheme } from '../theme';
import DynamicForm from './setting/dynamic-form.vue';

defineOptions({ name: 'AjDesignerOptionsPanel' });

defineProps({
  // 当前页签：first 配置、second 数据、third 坐标
  activeName: {
    type: String,
    required: true,
  },
  // 当前组件（或大屏）的配置项：{ setup, collapse?, data, position }
  widgetOptions: {
    type: Object as PropType<Record<string, any>>,
    required: true,
  },
  // 图层列表、当前组件下标、各组件动态数据集的参数：配置页签里的组件联动用
  layerWidget: {
    type: Array as PropType<any[]>,
    required: true,
  },
  widgetIndex: {
    type: Number,
    required: true,
  },
  widgetParamsConfig: {
    type: Array as PropType<any[]>,
    required: true,
  },
  // 数据面板所属的组件：选中其他组件时数据面板重建，未点「刷新」的修改不留到新组件上
  dataPanelOwner: {
    type: String,
    required: true,
  },
});
const emit = defineEmits<{
  changed: [kind: 'data' | 'position' | 'setup', value: any];
  'update:activeName': [value: string];
}>();
</script>

<template>
  <ConfigProvider :theme="dashboardDesignerTheme">
    <Tabs
      :active-key="activeName"
      type="card"
      class="aj-designer-card-tabs aj-designer-tabs-stretch"
      @update:active-key="(value) => emit('update:activeName', String(value))"
    >
      <Tabs.TabPane
        v-if="!isEmpty(widgetOptions.setup) || !isEmpty(widgetOptions.collapse)"
        key="first"
        tab="配置"
      >
        <DynamicForm
          :options="widgetOptions.setup"
          :layer-widget="layerWidget"
          :widget-index="widgetIndex"
          :widget-params-config="widgetParamsConfig"
          @on-changed="(val) => emit('changed', 'setup', val)"
        />
      </Tabs.TabPane>
      <Tabs.TabPane v-if="!isEmpty(widgetOptions.data)" key="second" tab="数据">
        <!-- 数据面板按组件重建（见 dataPanelOwner）：面板上未点「刷新」的修改只属于这个组件 -->
        <DynamicForm
          :key="dataPanelOwner"
          :options="widgetOptions.data"
          @on-changed="(val) => emit('changed', 'data', val)"
        />
      </Tabs.TabPane>
      <Tabs.TabPane
        v-if="!isEmpty(widgetOptions.position)"
        key="third"
        tab="坐标"
      >
        <DynamicForm
          :options="widgetOptions.position"
          @on-changed="(val) => emit('changed', 'position', val)"
        />
      </Tabs.TabPane>
    </Tabs>
  </ConfigProvider>
</template>
