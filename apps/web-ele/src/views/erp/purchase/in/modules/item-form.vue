<script lang="ts" setup>
import type { PurchaseInItemRow } from '../data';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import {
  formatCount,
  formatYuan,
  multiplyAmount,
  percentToRatio,
} from '@vben/utils';

import { ElInput, ElInputNumber, ElOption, ElSelect } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleProductList } from '#/api/erp/product/product';
import { getStockCount } from '#/api/erp/stock/stock';
import { getSimpleWarehouseList } from '#/api/erp/stock/warehouse';
import { buildStatusOptions } from '#/utils/format';

import { useFormItemColumns } from '../data';

interface Props {
  items?: PurchaseInItemRow[];
  disabled?: boolean;
  discountPercent?: number;
  otherPrice?: number;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  disabled: false,
  discountPercent: 0,
  otherPrice: 0,
});

const emit = defineEmits<{
  'update:discountPrice': [discountPrice: number | undefined];
  'update:items': [items: PurchaseInItemRow[]];
  'update:otherPrice': [otherPrice: number];
  'update:totalPrice': [totalPrice: number];
}>();

const tableData = ref<PurchaseInItemRow[]>([]);
const productOptions = ref<any[]>([]);
const warehouseOptions = ref<any[]>([]);

const summaries = computed(() => ({
  count: tableData.value.reduce((sum, item) => sum + (item.count || 0), 0),
  totalProductPrice: tableData.value.reduce(
    (sum, item) => sum + (item.totalProductPrice || 0),
    0,
  ),
  taxPrice: tableData.value.reduce(
    (sum, item) => sum + (item.taxPrice || 0),
    0,
  ),
  totalPrice: tableData.value.reduce(
    (sum, item) => sum + (item.totalPrice || 0),
    0,
  ),
}));

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useFormItemColumns(tableData.value, props.disabled),
    data: tableData.value,
    minHeight: 250,
    autoResize: true,
    border: true,
    rowConfig: {
      keyField: 'seq',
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

/** 为未选择仓库的明细回填默认仓库 */
async function applyDefaultWarehouse(items: PurchaseInItemRow[]) {
  if (props.disabled) {
    return false;
  }
  const warehouse = warehouseOptions.value.find(
    (item) => item.defaultStatus && !item.disabled,
  );
  if (!warehouse) {
    return false;
  }
  let changed = false;
  for (const item of items) {
    if (item.warehouseId !== null && item.warehouseId !== undefined) {
      continue;
    }
    item.warehouseId = warehouse.id;
    if (item.productId) {
      item.stockCount =
        (await getStockCount(item.productId, warehouse.id)) || 0;
    }
    changed = true;
  }
  return changed;
}

/** 明细行变化时补默认仓库、计算金额并刷新表格，补了仓库则回写父组件 */
watch(
  () => props.items,
  async (items) => {
    if (!items) {
      return;
    }
    const changed = await applyDefaultWarehouse(items);
    items.forEach((item) => initRow(item));
    tableData.value = [...items];
    await nextTick(); // 特殊：保证 gridApi 已经初始化
    await gridApi.grid.reloadData(tableData.value);
    // 更新表格列配置（目的：原数量、已入库动态列）
    const columns = useFormItemColumns(tableData.value, props.disabled);
    await gridApi.grid.reloadColumn(columns || []);
    if (changed) {
      emit('update:items', [...tableData.value]);
    }
  },
  {
    immediate: true,
  },
);

watch(
  () => [tableData.value, props.discountPercent, props.otherPrice],
  () => {
    const totalPrice = tableData.value.reduce(
      (prev, curr) => prev + (curr.totalPrice || 0),
      0,
    );
    const discountPrice =
      props.discountPercent === null || props.discountPercent === undefined
        ? 0
        : multiplyAmount(totalPrice, percentToRatio(props.discountPercent));
    const discountedPrice = totalPrice - discountPrice!;
    const finalTotalPrice = discountedPrice + (props.otherPrice || 0);

    // 通知父组件更新
    emit('update:discountPrice', discountPrice);
    // 仅在清空时回填 0；不回写当前值，避免同一 tick 内以旧 prop 覆盖刚输入的其他费用
    if (!props.otherPrice && props.otherPrice !== 0) {
      emit('update:otherPrice', 0);
    }
    emit('update:totalPrice', finalTotalPrice);
  },
  { deep: true },
);

/** 移除采购入库项 */
function handleRemove(row: PurchaseInItemRow) {
  // TODO @芋艿
  const index = tableData.value.findIndex((item) => item.seq === row.seq);
  if (index !== -1) {
    tableData.value.splice(index, 1);
  }
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
}

/** 处理仓库变更 */
async function handleWarehouseChange(row: PurchaseInItemRow) {
  const stockCount = await getStockCount(row.productId!, row.warehouseId!);
  row.stockCount = stockCount || 0;
  handleRowChange(row);
}

/** 处理行数据变更 */
function handleRowChange(row: any) {
  const index = tableData.value.findIndex((item) => item.seq === row.seq);
  if (index === -1) {
    tableData.value.push(row);
  } else {
    tableData.value[index] = row;
  }
  emit('update:items', [...tableData.value]);
}

/** 初始化行数据 */
function initRow(row: PurchaseInItemRow) {
  if (
    row.productPrice !== null &&
    row.productPrice !== undefined &&
    row.count !== null &&
    row.count !== undefined
  ) {
    row.totalProductPrice = multiplyAmount(row.productPrice, row.count) ?? 0;
    row.taxPrice =
      multiplyAmount(
        row.totalProductPrice,
        percentToRatio(row.taxPercent || 0),
      ) ?? 0;
    row.totalPrice = row.totalProductPrice + row.taxPrice;
  } else {
    row.totalProductPrice = undefined;
    row.taxPrice = undefined;
    row.totalPrice = undefined;
  }
}

/** 校验采购入库项 */
function validate() {
  for (let i = 0; i < tableData.value.length; i++) {
    const item = tableData.value[i];
    if (item) {
      if (!item.productId) {
        throw new Error(`第 ${i + 1} 行：产品不能为空`);
      }
      if (!item.productUnitId) {
        throw new Error(`第 ${i + 1} 行：产品单位不能为空`);
      }
      if (!item.warehouseId) {
        throw new Error(`第 ${i + 1} 行：仓库不能为空`);
      }
      if (!item.count || item.count <= 0) {
        throw new Error(`第 ${i + 1} 行：产品数量不能为空`);
      }
      // 单价允许为 0，只拦截未填
      if (item.productPrice === null || item.productPrice === undefined) {
        throw new Error(`第 ${i + 1} 行：产品单价不能为空`);
      }
    }
  }
}

/** 初始化 */
onMounted(async () => {
  productOptions.value = await getSimpleProductList();
  warehouseOptions.value = buildStatusOptions(await getSimpleWarehouseList());
  if (await applyDefaultWarehouse(tableData.value)) {
    emit('update:items', [...tableData.value]);
  }
});

defineExpose({
  validate,
});
</script>

<template>
  <Grid class="w-full">
    <template #warehouseId="{ row }">
      <ElSelect
        v-model="row.warehouseId"
        :disabled="disabled"
        placeholder="请选择仓库"
        filterable
        class="w-full"
        @change="handleWarehouseChange(row)"
      >
        <ElOption
          v-for="item in warehouseOptions"
          :key="item.id"
          :label="item.name"
          :value="item.id"
          :disabled="item.disabled"
        />
      </ElSelect>
    </template>
    <template #productId="{ row }">
      <ElSelect
        v-model="row.productId"
        disabled
        placeholder="请选择产品"
        filterable
        class="w-full"
      >
        <ElOption
          v-for="item in productOptions"
          :key="item.id"
          :label="item.name"
          :value="item.id"
        />
      </ElSelect>
    </template>
    <template #count="{ row }">
      <ElInputNumber
        v-if="!disabled"
        v-model="row.count"
        :min="0"
        :precision="3"
        controls-position="right"
        class="!w-full"
        @change="handleRowChange(row)"
      />
      <span v-else>{{ formatCount(row.count) }}</span>
    </template>
    <template #productPrice="{ row }">
      <ElInputNumber
        v-if="!disabled"
        v-model="row.productPrice"
        :min="0"
        :precision="2"
        controls-position="right"
        class="!w-full"
        @change="handleRowChange(row)"
      />
      <span v-else>{{ formatYuan(row.productPrice) }}</span>
    </template>
    <template #remark="{ row }">
      <ElInput
        v-if="!disabled"
        v-model="row.remark"
        class="w-full"
        @change="handleRowChange(row)"
      />
      <span v-else>{{ row.remark }}</span>
    </template>
    <template #taxPercent="{ row }">
      <ElInputNumber
        v-if="!disabled"
        v-model="row.taxPercent"
        :min="0"
        :max="100"
        :precision="2"
        controls-position="right"
        class="!w-full"
        @change="handleRowChange(row)"
      />
      <span v-else>{{ row.taxPercent }}</span>
    </template>
    <template #actions="{ row }">
      <TableAction
        :actions="[
          {
            label: '删除',
            type: 'danger',
            link: true,
            popConfirm: {
              title: '确认删除该产品吗？',
              confirm: handleRemove.bind(null, row),
            },
          },
        ]"
      />
    </template>

    <template #bottom>
      <div class="mt-2 rounded border border-border bg-muted p-2">
        <div class="flex justify-between text-sm text-muted-foreground">
          <span class="font-medium text-foreground">合计：</span>
          <div class="flex space-x-4">
            <span>数量：{{ formatCount(summaries.count) }}</span>
            <span> 金额：{{ formatYuan(summaries.totalProductPrice) }} </span>
            <span>税额：{{ formatYuan(summaries.taxPrice) }}</span>
            <span> 税额合计：{{ formatYuan(summaries.totalPrice) }} </span>
          </div>
        </div>
      </div>
    </template>
  </Grid>
</template>
