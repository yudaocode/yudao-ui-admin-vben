<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmSalarySlipTemplateOptionVO } from '#/api/hrm/salary/slip/template';

import { computed, nextTick, watch } from 'vue';

import {
  HrmSalaryOptionCategoryCode,
  HrmSalaryOptionCode,
  HrmSalarySlipTemplateOptionType,
} from '@vben/constants';

import { Input, Select, Switch, Tag } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';

import { useTemplateOptionGridColumns } from '../template/data';

defineOptions({ name: 'HrmSalarySlipTemplateOptionEditor' });

const props = withDefaults(
  defineProps<{
    maxHeight?: number;
    modelValue?: HrmSalarySlipTemplateOptionVO[];
  }>(),
  { maxHeight: 420, modelValue: () => [] },
);
const emit = defineEmits<{
  remove: [option: HrmSalarySlipTemplateOptionVO];
  'update:modelValue': [options: HrmSalarySlipTemplateOptionVO[]];
}>();

const categoryOptions = computed(() =>
  (props.modelValue || [])
    .filter((item) => item.type === HrmSalarySlipTemplateOptionType.CATEGORY)
    .toSorted(compareOption),
);

const displayOptions = computed(() => {
  const options = props.modelValue || [];
  const result: HrmSalarySlipTemplateOptionVO[] = [];
  categoryOptions.value.forEach((category) => {
    result.push(
      category,
      ...options
        .filter(
          (item) =>
            item.type === HrmSalarySlipTemplateOptionType.ITEM &&
            item.parentCode === category.code,
        )
        .toSorted(compareOption),
    );
  });
  result.push(
    ...options
      .filter(
        (item) =>
          item.type === HrmSalarySlipTemplateOptionType.ITEM &&
          !categoryOptions.value.some(
            (category) => category.code === item.parentCode,
          ),
      )
      .toSorted(compareOption),
  );
  return result;
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useTemplateOptionGridColumns(),
    maxHeight: props.maxHeight,
    minHeight: 180,
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'code', isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<HrmSalarySlipTemplateOptionVO>,
});

watch(
  displayOptions,
  async (options) => {
    await nextTick();
    await gridApi.grid.reloadData(options);
  },
  { immediate: true },
);

/** 按排序比较模板明细 */
function compareOption(
  first: HrmSalarySlipTemplateOptionVO,
  second: HrmSalarySlipTemplateOptionVO,
) {
  return (first.sort || 0) - (second.sort || 0);
}

/** 获取下一个排序值 */
function getNextSort() {
  return (
    Math.max(0, ...(props.modelValue || []).map((item) => item.sort || 0)) + 1
  );
}

/** 添加分类 */
function addCategory() {
  const codes = (props.modelValue || [])
    .map((item) => item.code)
    .filter((code): code is number => code !== undefined);
  emit('update:modelValue', [
    ...(props.modelValue || []),
    {
      code: Math.min(-1, ...codes.filter((item) => item < 0)) - 1,
      hidden: false,
      name: '新分类',
      sort: getNextSort(),
      type: HrmSalarySlipTemplateOptionType.CATEGORY,
    },
  ]);
}

/** 删除模板明细 */
function removeOption(option: HrmSalarySlipTemplateOptionVO) {
  emit(
    'update:modelValue',
    (props.modelValue || [])
      .filter((item) => item !== option)
      .map((item) =>
        option.type === HrmSalarySlipTemplateOptionType.CATEGORY &&
        item.parentCode === option.code
          ? { ...item, parentCode: undefined }
          : item,
      ),
  );
  emit('remove', option);
}

/** 切换明细显示 */
function handleVisibleChange(
  option: HrmSalarySlipTemplateOptionVO,
  visible: boolean,
) {
  option.hidden = !visible;
  emit('update:modelValue', [...(props.modelValue || [])]);
}

/** 移动模板明细 */
function moveOption(option: HrmSalarySlipTemplateOptionVO, offset: number) {
  const siblings = getSiblingOptions(option);
  const target = siblings[siblings.indexOf(option) + offset];
  if (!target) {
    return;
  }
  const sort = option.sort;
  option.sort = target.sort;
  target.sort = sort;
  emit('update:modelValue', [...(props.modelValue || [])]);
}

/** 获取同级模板明细 */
function getSiblingOptions(option: HrmSalarySlipTemplateOptionVO) {
  return (props.modelValue || [])
    .filter((item) =>
      option.type === HrmSalarySlipTemplateOptionType.CATEGORY
        ? item.type === HrmSalarySlipTemplateOptionType.CATEGORY
        : item.type === HrmSalarySlipTemplateOptionType.ITEM &&
          item.parentCode === option.parentCode,
    )
    .toSorted(compareOption);
}

/** 是否为同级第一项 */
function isFirstOption(option: HrmSalarySlipTemplateOptionVO) {
  return getSiblingOptions(option)[0] === option;
}

/** 是否为同级最后一项 */
function isLastOption(option: HrmSalarySlipTemplateOptionVO) {
  const siblings = getSiblingOptions(option);
  return siblings[siblings.length - 1] === option;
}

/** 校验模板明细 */
function validate() {
  if (displayOptions.value.some((item) => !item.name?.trim())) {
    return '模板明细名称不能为空';
  }
  if (displayOptions.value.some((item) => (item.name?.length || 0) > 64)) {
    return '模板明细名称不能超过 64 个字符';
  }
  if (displayOptions.value.some((item) => (item.remark?.length || 0) > 255)) {
    return '模板明细备注不能超过 255 个字符';
  }
  if (
    categoryOptions.value.some(
      (category) =>
        !displayOptions.value.some(
          (item) =>
            item.type === HrmSalarySlipTemplateOptionType.ITEM &&
            item.parentCode === category.code,
        ),
    )
  ) {
    return '模板分类下至少需要保留一个工资项';
  }
}

/** 获取规范化后的模板明细 */
function getNormalizedOptions() {
  return displayOptions.value.map((item, index) => ({
    ...item,
    parentCode:
      item.type === HrmSalarySlipTemplateOptionType.CATEGORY
        ? HrmSalaryOptionCategoryCode.ROOT
        : item.parentCode || HrmSalaryOptionCategoryCode.ROOT,
    sort: index + 1,
  }));
}

defineExpose({ getNormalizedOptions, validate });
</script>

<template>
  <div class="w-full">
    <div class="mb-3 flex items-center gap-3">
      <TableAction
        :actions="[
          {
            label: '新增分类',
            type: 'primary',
            icon: ACTION_ICON.ADD,
            onClick: addCategory,
          },
        ]"
      />
      <slot name="actions"></slot>
    </div>
    <Grid class="w-full">
      <template #type="{ row }">
        <Tag
          :color="
            row.type === HrmSalarySlipTemplateOptionType.CATEGORY
              ? 'blue'
              : 'default'
          "
        >
          {{
            row.type === HrmSalarySlipTemplateOptionType.CATEGORY
              ? '分类'
              : '工资项'
          }}
        </Tag>
      </template>
      <template #name="{ row }">
        <Input
          v-model:value="row.name"
          :maxlength="64"
          placeholder="请输入名称"
        />
      </template>
      <template #parentCode="{ row }">
        <Select
          v-if="row.type === HrmSalarySlipTemplateOptionType.ITEM"
          v-model:value="row.parentCode"
          :options="
            categoryOptions.map((category) => ({
              label: category.name,
              value: category.code,
            }))
          "
          allow-clear
          class="w-full"
          placeholder="不分类"
        />
      </template>
      <template #hidden="{ row }">
        <Switch
          :checked="!row.hidden"
          :disabled="row.code === HrmSalaryOptionCode.REAL_PAY"
          @change="(checked) => handleVisibleChange(row, Boolean(checked))"
        />
      </template>
      <template #remark="{ row }">
        <Input
          v-model:value="row.remark"
          allow-clear
          :maxlength="255"
          placeholder="展示在工资条提示中"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '上移',
              type: 'link',
              disabled: isFirstOption(row),
              onClick: moveOption.bind(null, row, -1),
            },
            {
              label: '下移',
              type: 'link',
              disabled: isLastOption(row),
              onClick: moveOption.bind(null, row, 1),
            },
            {
              label: '删除',
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              disabled: row.code === HrmSalaryOptionCode.REAL_PAY,
              onClick: removeOption.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
