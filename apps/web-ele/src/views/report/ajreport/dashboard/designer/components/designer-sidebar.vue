<!--
  大屏设计器的左侧栏：「工具栏」页签按分组列出可拖入的组件，「图层」页签列出画布上的组件并可拖动排序；
  输入图层名称或选择组件类型时只列出同时匹配的图层（可点选，不能拖动排序），都清空后恢复完整列表。
  编组的图层右侧标「组N」，点选时由设计器整组选中。
  静态布局（容器、组件条目、图标框）写在模板的 UnoCSS 类上；两个 el-tabs 的样式（组件根与内部节点覆盖）
  由本应用 designer/designer.scss 的 .layout-left、.chart-type .type-left 规则提供，这两个类名要保留。
  显示与否（v-if）和折叠按钮留在 @vben/plugins 的设计器 index.vue。拖入、点选、排序都只往外发事件，由它处理。
-->
<script lang="ts" setup>
import type { PropType } from 'vue';

import { computed, ref, watch } from 'vue';

import { useSortable } from '@vben/hooks';
import { Icon } from '@vben/plugins/ajreport/dashboard/designer-shared';

import { ElInput, ElOption, ElSelect, ElTabPane, ElTabs } from 'element-plus';

defineOptions({ name: 'AjDesignerSidebar' });

const props = defineProps({
  // 左侧栏宽度（px）
  width: {
    type: Number,
    required: true,
  },
  // 工具栏分组：[{ name, list: [{ code, label, icon }] }]，来自 tools/index.ts
  widgetTools: {
    type: Array as PropType<any[]>,
    required: true,
  },
  // 图层列表：[{ key, icon, code, widgetId, groupId, label }]，由 index.vue 按画布组件生成（v-model:layer-widget）
  layerWidget: {
    type: Array as PropType<any[]>,
    required: true,
  },
  // 当前选中组件的下标，用来高亮图层
  widgetIndex: {
    type: Number,
    required: true,
  },
});
const emit = defineEmits([
  'dragStart',
  'dragEnd',
  'update:layerWidget',
  'layerSort',
  'layerClick',
]);

const layerKeyword = ref(''); // 图层筛选：按图层名称（不区分大小写）
const layerType = ref(''); // 图层筛选：按组件类型 code，空为全部

/** 当前图层里出现过的组件类型，按首次出现的顺序；名称取工具栏里的组件名 */
const layerTypeOptions = computed(() => {
  const tools = props.widgetTools.flatMap((group) => group.list);
  const codes = [...new Set(props.layerWidget.map((item) => item.code))];
  return codes.map((code) => ({
    code,
    label: tools.find((tool) => tool.code === code)?.label ?? code,
  }));
});

// 选中类型的图层都被删掉后，清空类型筛选
watch(layerTypeOptions, (options) => {
  if (
    layerType.value &&
    !options.some((option) => option.code === layerType.value)
  ) {
    layerType.value = '';
  }
});

/** 编组标记的样式：图层条目右侧的小标签 */
const groupTagClass =
  'ml-auto shrink-0 rounded-2px border border-solid border-[#409eff] px-4px leading-16px text-[#409eff] !text-11px';

/** 编组序号：按图层里首次出现的顺序编为 1、2、3……，只用于图层栏区分同组 */
const groupNumbers = computed(() => {
  const numbers = new Map<string, number>();
  props.layerWidget.forEach((item) => {
    if (item.groupId && !numbers.has(item.groupId)) {
      numbers.set(item.groupId, numbers.size + 1);
    }
  });
  return numbers;
});

/** 名称包含关键字、且类型匹配的图层，带在完整列表里的下标 */
const filteredLayers = computed(() => {
  const keyword = layerKeyword.value.trim().toLowerCase();
  return props.layerWidget
    .map((item, index) => ({ item, index }))
    .filter(
      ({ item }) =>
        String(item.label ?? '')
          .toLowerCase()
          .includes(keyword) &&
        (!layerType.value || item.code === layerType.value),
    );
});

/** SortableJS 排序事件里用到的字段 */
interface LayerSortEvent {
  from: HTMLElement;
  item: HTMLElement;
  newIndex?: number;
  oldIndex?: number;
  preventDefault: () => void;
}

/**
 * 图层拖动排序结束：SortableJS 已经移动了 DOM，先把条目放回原位，列表顺序仍交给 v-for 渲染；
 * 再按原 vuedraggable 的顺序发事件：先 update:layerWidget（移动后的列表），再 layerSort（带 oldIndex、newIndex）
 */
const handleLayerUpdate = (evt: LayerSortEvent) => {
  const { from, item, newIndex, oldIndex } = evt;
  if (oldIndex === undefined || newIndex === undefined) {
    return;
  }
  item.remove();
  if (oldIndex === 0) {
    from.children[0]?.before(item);
  } else {
    from.children[oldIndex - 1]?.after(item);
  }
  const list = [...props.layerWidget];
  list.splice(newIndex, 0, ...list.splice(oldIndex, 1));
  emit('update:layerWidget', list);
  emit('layerSort', evt);
};

// 不用 vuedraggable：它的 UMD 包在模块初始化时调用 Function('return this')，严格 CSP（无 unsafe-eval）下会被拦截并上报
/** 图层排序列表的容器；筛选图层时不渲染，每次重新出现都重新绑定 SortableJS */
const layerListRef = ref<HTMLElement>();
watch(layerListRef, async (el, _old, onCleanup) => {
  let sortable: null | { destroy: () => void } = null;
  let cleaned = false;
  onCleanup(() => {
    cleaned = true;
    sortable?.destroy();
  });
  if (!el) {
    return;
  }
  const { initializeSortable } = useSortable(el, {
    animation: 300,
    delay: 0,
    onUpdate: (evt) => handleLayerUpdate(evt),
  });
  sortable = await initializeSortable();
  if (cleaned) {
    sortable.destroy();
  }
});
</script>

<template>
  <div
    class="box-border inline-block h-full overflow-x-hidden overflow-y-auto border-0 bg-[#263445]"
    :style="{ width: `${width}px` }"
  >
    <ElTabs class="layout-left" type="border-card" :stretch="true">
      <!-- 左侧组件栏-->
      <ElTabPane label="工具栏">
        <template #label>
          <Icon icon="ep:calendar" class="icon" />工具栏
        </template>
        <div class="chart-type flex flex-row overflow-hidden">
          <ElTabs class="type-left" tab-position="left">
            <ElTabPane
              v-for="(item, index) in widgetTools"
              :key="index"
              :label="item.name"
            >
              <li
                v-for="(it, idx) in item.list"
                :key="idx"
                draggable="true"
                @dragstart="$emit('dragStart', it.code)"
                @dragend="$emit('dragEnd')"
              >
                <div
                  class="relative mb-[1px] h-[48px] w-full flex cursor-pointer items-center px-[6px] text-[12px]"
                >
                  <span
                    class="mr-[10px] block h-[30px] w-[53px] border border-[#3a4659] border-solid bg-[#282a30] text-center leading-[30px] text-[#409eff]"
                  >
                    <i class="iconfont" :class="it.icon"></i>
                  </span>
                  <span class="!text-[12px]">{{ it.label }}</span>
                </div>
              </li>
            </ElTabPane>
          </ElTabs>
        </div>
      </ElTabPane>
      <!-- 左侧图层-->
      <ElTabPane label="图层">
        <div class="flex flex-col gap-[6px] px-[6px] py-[6px]">
          <ElInput
            v-model="layerKeyword"
            size="small"
            clearable
            placeholder="按图层名称筛选"
          />
          <ElSelect
            v-model="layerType"
            size="small"
            clearable
            placeholder="全部组件类型"
          >
            <ElOption
              v-for="option in layerTypeOptions"
              :key="option.code"
              :label="option.label"
              :value="option.code"
            />
          </ElSelect>
        </div>
        <!-- 筛选时：只列出匹配的图层，下标仍是在完整列表里的位置，用于点选与高亮 -->
        <template v-if="layerKeyword.trim() || layerType">
          <div
            v-for="{ item, index } in filteredLayers"
            :key="item.key"
            class="relative mb-[1px] h-[48px] w-full flex cursor-pointer items-center px-[6px] text-[12px]"
            :class="widgetIndex === index ? 'is-active' : ''"
            @click="$emit('layerClick', $event, index)"
          >
            <span
              class="mr-[10px] block h-[30px] w-[53px] border border-[#3a4659] border-solid bg-[#282a30] text-center leading-[30px] text-[#409eff]"
            >
              <i class="iconfont" :class="item.icon"></i>
            </span>
            <span class="!text-[12px]">{{ item.label }}</span>
            <span v-if="item.groupId" :class="groupTagClass">
              组{{ groupNumbers.get(item.groupId) }}
            </span>
          </div>
          <div
            v-if="filteredLayers.length === 0"
            class="py-[20px] text-center text-[12px] text-[#8a96a3]"
          >
            没有匹配的图层
          </div>
        </template>
        <!-- 完整列表：可拖动排序（SortableJS 绑定在这个容器上） -->
        <div v-else ref="layerListRef">
          <div
            v-for="(item, index) in layerWidget"
            :key="item.key"
            class="relative mb-[1px] h-[48px] w-full flex cursor-pointer items-center px-[6px] text-[12px]"
            :class="widgetIndex === index ? 'is-active' : ''"
            @click="$emit('layerClick', $event, index)"
          >
            <span
              class="mr-[10px] block h-[30px] w-[53px] border border-[#3a4659] border-solid bg-[#282a30] text-center leading-[30px] text-[#409eff]"
            >
              <i class="iconfont" :class="item.icon"></i>
            </span>
            <span class="!text-[12px]">{{ item.label }}</span>
            <span v-if="item.groupId" :class="groupTagClass">
              组{{ groupNumbers.get(item.groupId) }}
            </span>
          </div>
        </div>
      </ElTabPane>
    </ElTabs>
  </div>
</template>
