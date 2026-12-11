<!-- 尺寸写在 DataV 组件根节点上（同 widgetDecoration）：DataV 只监听自身根节点的 style 变化重新计算尺寸，
     写在外层 div 上时，设计器里拖动改变大小后边框不跟随 -->
<script lang="ts">
import { defineAsyncComponent } from 'vue';

import { loadHostModule } from '../../../shims/modules';

// DataV 边框/装饰（@kjgl77/datav-vue3，Vue 3 版）只在用到时动态加载，不静态导入、不全局注册。
// 动态加载（样式 dist/style.css 随同一次加载注入，其选择器均以 .dv- 为前缀，见 shims/modules.ts）；加载失败时不渲染边框。
const asyncComponents: Record<string, any> = {};
const getDvComponent = (showtype: string) => {
  // showtype 形如 'dv-border-Box-3'，对应 datav-vue3 的具名导出 BorderBox3
  const match = /(\d+)$/.exec(showtype || '');
  if (!match) {
    return null;
  }
  const exportName = `BorderBox${match[1]}`;
  if (!asyncComponents[exportName]) {
    asyncComponents[exportName] = defineAsyncComponent(async () => {
      const mod = await loadHostModule('datav');
      return mod[exportName];
    });
  }
  return asyncComponents[exportName];
};
</script>
<script lang="ts" setup>
import { computed } from 'vue';

defineOptions({ name: 'WidgetBorder' });

const props = defineProps({
  value: {
    type: Object,
    default: undefined,
  },
  ispreview: Boolean,
  widgetIndex: {
    type: Number,
    default: 0,
  }, // 当前组件，在工作区变量widgetInWorkbench中的索引
});

const dvComponent = computed(() => getDvComponent(props.value!.setup.showtype));
const styleObj = computed(() => {
  const optionsStyle = props.value!.position; // 样式
  return {
    position: (props.ispreview ? 'absolute' : 'static') as
      | 'absolute'
      | 'static',
    width: `${optionsStyle.width}px`,
    height: `${optionsStyle.height}px`,
    left: `${optionsStyle.left}px`,
    top: `${optionsStyle.top}px`,
  };
});
</script>
<template>
  <div>
    <component :is="dvComponent" :style="styleObj" />
  </div>
</template>
