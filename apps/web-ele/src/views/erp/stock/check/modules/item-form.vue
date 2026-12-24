<script lang="ts" setup>
import type { StockCheckItemRow } from '../data';

import type { ErpProductRespVO } from '#/api/erp/product/product';

import { computed, nextTick, onMounted, ref, watch } from 'vue';

import { formatCount, formatYuan, multiplyAmount } from '@vben/utils';

import { ElInput, ElInputNumber, ElOption, ElSelect } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleProductList } from '#/api/erp/product/product';
import { getStockCount } from '#/api/erp/stock/stock';
import { getSimpleWarehouseList } from '#/api/erp/stock/warehouse';
import { buildStatusOptions } from '#/utils/format';

import { useFormItemColumns } from '../data';

interface Props {
  items?: StockCheckItemRow[];
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  disabled: false,
});

const emit = defineEmits<{
  import: [];
  'update:items': [items: StockCheckItemRow[]];
}>();

const tableData = ref<StockCheckItemRow[]>([]);
const productOptions = ref<(ErpProductRespVO & { disabled: boolean })[]>([]);
const warehouseOptions = ref<any[]>([]);

const summaries = computed(() => ({
  count: tableData.value.reduce((sum, item) => sum + (item.count || 0), 0),
  totalPrice: tableData.value.reduce(
    (sum, item) => sum + (item.totalPrice || 0),
    0,
  ),
}));

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useFormItemColumns(props.disabled),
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

/** 明细行变化时计算各行金额并刷新表格 */
watch(
  () => props.items,
  async (items) => {
    if (!items) {
      return;
    }
    items.forEach((item) => initRow(item));
    tableData.value = [...items];
    await nextTick(); // 特殊：保证 gridApi 已经初始化
    await gridApi.grid.reloadData(tableData.value);
  },
  {
    immediate: true,
  },
);

/** 添加库存盘点项 */
function handleAdd() {
  const newRow = {
    id: undefined,
    warehouseId: warehouseOptions.value.find(
      (item) => item.defaultStatus && !item.disabled,
    )?.id,
    productId: undefined,
    productUnitName: undefined,
    productBarCode: undefined,
    productPrice: undefined,
    stockCount: undefined,
    actualCount: undefined,
    count: undefined,
    totalPrice: undefined,
    remark: undefined,
  };
  tableData.value.push(newRow);
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
}

/** 移除库存盘点项 */
function handleRemove(row: StockCheckItemRow) {
  // TODO @芋艿
  const index = tableData.value.findIndex((item) => item.seq === row.seq);
  if (index !== -1) {
    tableData.value.splice(index, 1);
  }
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
}

/** 处理仓库变更 */
async function handleWarehouseChange(warehouseId: any, row: any) {
  const warehouse = warehouseOptions.value.find((w) => w.id === warehouseId);
  if (!warehouse) {
    return;
  }
  row.warehouseId = warehouseId;

  // 如果已选择产品，重新获取库存
  if (row.productId) {
    row.stockCount = (await getStockCount(row.productId, warehouseId)) || 0;
    row.actualCount = row.stockCount;
  }

  handleRowChange(row);
}

/** 处理产品变更 */
async function handleProductChange(productId: any, row: any) {
  const product = productOptions.value.find((p) => p.id === productId);
  if (!product) {
    return;
  }
  row.productId = productId;
  row.productUnitId = product.unitId;
  row.productBarCode = product.barCode;
  row.productUnitName = product.unitName;
  row.productName = product.name;
  row.stockCount = row.warehouseId
    ? (await getStockCount(productId, row.warehouseId)) || 0
    : (await getStockCount(productId)) || 0;
  row.actualCount = row.stockCount || 0;
  row.productPrice = product.minPrice ?? 0;
  row.count = row.actualCount - row.stockCount || 0;
  handleRowChange(row);
}

/** 处理实际库存变更 */
function handleActualCountChange(actualCount: any, row: any) {
  row.actualCount = actualCount;
  handleRowChange(row);
}

/** 处理行数据变更 */
function handleRowChange(row: any) {
  row.count =
    row.stockCount !== undefined &&
    row.stockCount !== null &&
    row.actualCount !== undefined &&
    row.actualCount !== null
      ? row.actualCount - row.stockCount
      : undefined;
  row.totalPrice = multiplyAmount(row.productPrice, row.count);
  const index = tableData.value.findIndex((item) => item.seq === row.seq);
  if (index === -1) {
    tableData.value.push(row);
  } else {
    tableData.value[index] = row;
  }
  emit('update:items', [...tableData.value]);
}

/** 初始化行数据 */
function initRow(row: StockCheckItemRow) {
  row.totalPrice =
    row.productPrice !== null &&
    row.productPrice !== undefined &&
    row.count !== null &&
    row.count !== undefined
      ? (multiplyAmount(row.productPrice, row.count) ?? 0)
      : undefined;
}

/** 校验库存盘点项 */
function validate() {
  if (tableData.value.length === 0) {
    throw new Error('盘点项列表不能为空');
  }
  for (let i = 0; i < tableData.value.length; i++) {
    const item = tableData.value[i];
    if (item) {
      if (!item.warehouseId) {
        throw new Error(`第 ${i + 1} 行：仓库不能为空`);
      }
      if (!item.productId) {
        throw new Error(`第 ${i + 1} 行：产品不能为空`);
      }
      if (item.actualCount === null || item.actualCount === undefined) {
        throw new Error(`第 ${i + 1} 行：实际库存不能为空`);
      }
      if (item.actualCount < 0) {
        throw new Error(`第 ${i + 1} 行：实际库存不能小于 0`);
      }
    }
  }
}

/** 初始化 */
onMounted(async () => {
  productOptions.value = buildStatusOptions(await getSimpleProductList());
  warehouseOptions.value = buildStatusOptions(await getSimpleWarehouseList());
  // 目的：新增时，默认添加一行
  if (tableData.value.length === 0) {
    handleAdd();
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
        class="w-full"
        placeholder="请选择仓库"
        filterable
        :disabled="disabled"
        @change="handleWarehouseChange($event, row)"
      >
        <ElOption
          v-for="warehouse in warehouseOptions"
          :key="warehouse.id"
          :label="warehouse.name"
          :value="warehouse.id!"
          :disabled="warehouse.disabled"
        />
      </ElSelect>
    </template>
    <template #productId="{ row }">
      <ElSelect
        v-model="row.productId"
        class="w-full"
        placeholder="请选择产品"
        filterable
        :disabled="disabled"
        @change="handleProductChange($event, row)"
      >
        <ElOption
          v-for="product in productOptions"
          :key="product.id"
          :label="product.name"
          :value="product.id!"
          :disabled="product.disabled"
        />
      </ElSelect>
    </template>
    <template #actualCount="{ row }">
      <ElInputNumber
        v-if="!disabled"
        v-model="row.actualCount"
        :precision="3"
        controls-position="right"
        class="!w-full"
        @change="handleActualCountChange($event, row)"
      />
      <span v-else>{{ formatCount(row.actualCount) }}</span>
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
            <span> 金额：{{ formatYuan(summaries.totalPrice) }} </span>
          </div>
        </div>
      </div>
      <TableAction
        v-if="!disabled"
        class="mt-2 flex justify-center"
        :actions="[
          {
            label: '添加盘点产品',
            type: 'default',
            onClick: handleAdd,
          },
          {
            label: '导入明细',
            type: 'default',
            auth: ['erp:stock-check:create'],
            onClick: () => emit('import'),
          },
        ]"
      />
    </template>
  </Grid>
</template>
