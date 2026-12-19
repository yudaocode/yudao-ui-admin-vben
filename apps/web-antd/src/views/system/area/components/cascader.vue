<script lang="ts" setup>
import type { CascaderProps } from 'ant-design-vue';

import type { AreaNodeRespVO } from '#/api/system/area';

import { computed, onMounted, ref, watch } from 'vue';

import { Cascader } from 'ant-design-vue';

import { getAreaTree } from '#/api/system/area';

interface Props {
  allowClear?: boolean;
  changeOnSelect?: boolean; // 是否允许选中非末级地区
  maxLevel?: number; // 最多展示到第几级：1 省、2 市、3 区，不传展示全部
  modelValue?: number; // 选中的地区编号，回显时组件自行查找省市区路径
  placeholder?: string;
  showSearch?: boolean;
}

type AreaTreeNode = AreaNodeRespVO & {
  children?: AreaTreeNode[];
};

defineOptions({ name: 'AreaCascader' });

const props = withDefaults(defineProps<Props>(), {
  allowClear: false,
  changeOnSelect: false,
  maxLevel: undefined,
  modelValue: undefined,
  placeholder: '请选择省市区',
  showSearch: false,
});

const emit = defineEmits<{
  'update:modelValue': [value?: number];
}>();

const fieldNames = {
  children: 'children', // 子级字段
  label: 'name', // 标签字段
  value: 'id', // 值字段
};
const areaTree = ref<AreaTreeNode[]>([]);
const loading = ref(false);
const selectedPath = ref<number[]>(); // 选中的地区路径
const displayTree = computed(() =>
  limitAreaLevel(areaTree.value, props.maxLevel),
);

/**
 * 按层级裁剪地区树（1 省、2 市、3 区）
 *
 * 不使用 disabled 限制层级：级联选择器不会展开被禁用的节点，其下级也就选不到
 */
function limitAreaLevel(
  tree: AreaTreeNode[],
  maxLevel?: number,
  depth = 1,
): AreaTreeNode[] {
  if (!maxLevel) {
    return tree;
  }
  return tree.map((node) => ({
    ...node,
    children:
      depth < maxLevel && node.children?.length
        ? limitAreaLevel(node.children, maxLevel, depth + 1)
        : undefined,
  }));
}

/**
 * 查找地区编号对应的级联路径
 *
 * @param tree 地区树
 * @param areaId 地区编号
 * @returns 省市区编号路径
 */
function findAreaPath(
  tree: AreaTreeNode[],
  areaId?: number,
): number[] | undefined {
  if (areaId === undefined || areaId === null) {
    return undefined;
  }

  for (const area of tree) {
    if (area.id === undefined) {
      continue;
    }
    if (area.id === areaId) {
      return [area.id];
    }

    const childPath = area.children?.length
      ? findAreaPath(area.children, areaId)
      : undefined;
    if (childPath) {
      return [area.id, ...childPath];
    }
  }
}

/** 同步级联选择器展示路径 */
function syncSelectedPath() {
  selectedPath.value = findAreaPath(areaTree.value, props.modelValue);
}

/** 选择地区后回写最后一级地区编号 */
const handleChange: NonNullable<CascaderProps['onChange']> = (value) => {
  if (!value?.length) {
    emit('update:modelValue', undefined);
    return;
  }

  const path = Array.isArray(value[0]) ? value[0] : value;
  const leafValue = path.at(-1);
  const areaId = typeof leafValue === 'number' ? leafValue : Number(leafValue);
  emit('update:modelValue', Number.isNaN(areaId) ? undefined : areaId);
};

watch(() => props.modelValue, syncSelectedPath);

/** 初始化 */
onMounted(async () => {
  loading.value = true;
  try {
    areaTree.value = (await getAreaTree()) as AreaTreeNode[];
    syncSelectedPath();
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Cascader
    v-model:value="selectedPath"
    :allow-clear="allowClear"
    :change-on-select="changeOnSelect"
    :field-names="fieldNames"
    :loading="loading"
    :options="displayTree"
    :placeholder="placeholder"
    :show-search="showSearch"
    @change="handleChange"
  />
</template>
