<script lang="ts" setup>
import type { CodegenColumnRespVO } from '#/api/infra/codegen';
import type { DictTypeSimpleRespVO } from '#/api/system/dict/type';

import { nextTick, onMounted, ref, watch } from 'vue';

import { Checkbox, Input, Select } from 'antdv-next';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleDictTypeList } from '#/api/system/dict/type';
import { buildStatusOptions } from '#/utils/format';

import { useCodegenColumnTableColumns } from '../data';

const props = defineProps<{
  columns?: CodegenColumnRespVO[];
}>();

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useCodegenColumnTableColumns(),
    border: true,
    showOverflow: true,
    autoResize: true,
    keepSource: true,
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      enabled: false,
    },
  },
});

const dictTypeOptions = ref<(DictTypeSimpleRespVO & { disabled: boolean })[]>(
  [],
);

/** 字典类型过滤：支持 type 或 name，忽略大小写 */
function filterDictTypeOption(input: string, option: any) {
  const searchValue = input.toLowerCase();
  return (
    (option?.type || '').toLowerCase().includes(searchValue) ||
    (option?.name || '').toLowerCase().includes(searchValue)
  );
}

watch(
  () => props.columns,
  async (columns) => {
    if (!columns) {
      return;
    }
    await nextTick();
    gridApi.grid?.loadData(columns);
  },
  {
    immediate: true,
  },
);

/** 初始化 */
onMounted(async () => {
  dictTypeOptions.value = buildStatusOptions(await getSimpleDictTypeList());
});

defineExpose({
  getData: (): CodegenColumnRespVO[] =>
    gridApi.grid.getData() as CodegenColumnRespVO[],
});
</script>

<template>
  <Grid>
    <!-- 字段描述 -->
    <template #columnComment="{ row }">
      <Input v-model:value="row.columnComment" />
    </template>

    <!-- Java 类型 -->
    <template #javaType="{ row, column }">
      <Select
        v-model:value="row.javaType"
        style="width: 100%"
        :options="column.params.options"
      />
    </template>
    <!-- Java 属性 -->
    <template #javaField="{ row }">
      <Input v-model:value="row.javaField" />
    </template>

    <!-- 插入 -->
    <template #createOperation="{ row }">
      <Checkbox v-model:checked="row.createOperation" />
    </template>
    <!-- 编辑 -->
    <template #updateOperation="{ row }">
      <Checkbox v-model:checked="row.updateOperation" />
    </template>
    <!-- 列表 -->
    <template #listOperationResult="{ row }">
      <Checkbox v-model:checked="row.listOperationResult" />
    </template>
    <!-- 查询 -->
    <template #listOperation="{ row }">
      <Checkbox v-model:checked="row.listOperation" />
    </template>

    <!-- 查询方式 -->
    <template #listOperationCondition="{ row, column }">
      <Select
        v-model:value="row.listOperationCondition"
        class="w-full"
        :options="column.params.options"
      />
    </template>

    <!-- 允许空 -->
    <template #nullable="{ row }">
      <Checkbox v-model:checked="row.nullable" />
    </template>

    <!-- 显示类型 -->
    <template #htmlType="{ row, column }">
      <Select
        v-model:value="row.htmlType"
        class="w-full"
        :options="column.params.options"
      />
    </template>

    <!-- 字典类型 -->
    <template #dictType="{ row }">
      <Select
        :value="row.dictType"
        @change="(value) => (row.dictType = value ?? '')"
        class="w-full"
        allow-clear
        show-search
        :filter-option="filterDictTypeOption"
        :options="dictTypeOptions"
        :field-names="{ label: 'name', value: 'type' }"
      />
    </template>

    <!-- 示例 -->
    <template #example="{ row }">
      <Input v-model:value="row.example" />
    </template>
  </Grid>
</template>
