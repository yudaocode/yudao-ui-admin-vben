<script lang="ts" setup>
import type { MesMdItemTypeRespVO } from '#/api/mes/md/item/type';

import { computed, onMounted, ref, watch } from 'vue';

import { handleTree } from '@vben/utils';

import { Tooltip, TreeSelect } from 'ant-design-vue';

import { getSimpleItemTypeList } from '#/api/mes/md/item/type';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'MdItemTypeSelect', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    allowClear?: boolean;
    disabled?: boolean;
    modelValue?: number;
    placeholder?: string;
  }>(),
  {
    allowClear: true,
    disabled: false,
    modelValue: undefined,
    placeholder: '请选择物料分类',
  },
);

const emit = defineEmits<{
  change: [item: MesMdItemTypeRespVO | undefined];
  'update:modelValue': [value: number | undefined];
}>();

type ItemTypeNode = MesMdItemTypeRespVO & {
  children?: ItemTypeNode[];
  disabled?: boolean;
};

const allList = ref<MesMdItemTypeRespVO[]>([]); // 物料分类列表
const itemTypeTree = ref<ItemTypeNode[]>([]); // 物料分类树
const selectedItem = ref<MesMdItemTypeRespVO>(); // 当前选中分类

const selectValue = computed({
  // 选择器绑定值
  get: () => props.modelValue,
  set: (value: number | undefined) => {
    emit('update:modelValue', value);
  },
});

/** 递归将有子节点的分支节点标记为 disabled */
function markParentsDisabled(nodes: ItemTypeNode[]): ItemTypeNode[] {
  return nodes.map((node) => {
    const children = node.children?.length
      ? markParentsDisabled(node.children)
      : undefined;
    return {
      ...node,
      children,
      disabled: node.disabled || Boolean(children?.length),
    };
  });
}

/** 根据当前值同步 tooltip 展示的分类详情 */
function syncSelectedItem(value: number | undefined) {
  selectedItem.value =
    value === undefined
      ? undefined
      : allList.value.find((item) => item.id === value);
}

/** 除 v-model 外，额外抛出完整分类对象给业务表单使用 */
function handleChange(value: number | undefined) {
  syncSelectedItem(value);
  emit('change', selectedItem.value);
}

/** 查询物料分类树 */
async function getItemTypeTree() {
  allList.value = await getSimpleItemTypeList();
  itemTypeTree.value = markParentsDisabled(
    handleTree(buildStatusOptions(allList.value)),
  );
  syncSelectedItem(props.modelValue);
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue;
  return allList.value.find((item) => item.id === id)?.name ?? '';
}

watch(
  () => props.modelValue,
  (value) => {
    syncSelectedItem(value);
  },
);

/** 初始化 */
onMounted(getItemTypeTree);

/** 供父组件获取选项的显示文本 */
defineExpose({ format });
</script>

<template>
  <Tooltip :mouse-enter-delay="0.5" :open="selectedItem ? undefined : false">
    <template #title>
      <div v-if="selectedItem" class="leading-6">
        <div>编码：{{ selectedItem.code }}</div>
        <div>名称：{{ selectedItem.name }}</div>
        <div>备注：{{ selectedItem.remark }}</div>
      </div>
    </template>
    <TreeSelect
      v-bind="$attrs"
      v-model:value="selectValue"
      :allow-clear="allowClear"
      :disabled="disabled"
      :field-names="{ children: 'children', label: 'name', value: 'id' }"
      :placeholder="placeholder"
      :tree-data="itemTypeTree"
      class="w-full"
      show-search
      tree-default-expand-all
      tree-node-filter-prop="name"
      @change="handleChange"
    />
  </Tooltip>
</template>
