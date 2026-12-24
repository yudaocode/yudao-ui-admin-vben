<script lang="ts" setup>
import type { StockMoveItemRow } from '../data';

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
  items?: StockMoveItemRow[];
  disabled?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  disabled: false,
});

const emit = defineEmits<{
  import: [];
  'update:items': [items: StockMoveItemRow[]];
}>();

const tableData = ref<StockMoveItemRow[]>([]);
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

/** 添加库存调拨项 */
function handleAdd() {
  const newRow = {
    id: undefined,
    fromWarehouseId: warehouseOptions.value.find(
      (item) => item.defaultStatus && !item.disabled,
    )?.id,
    toWarehouseId: undefined,
    productId: undefined,
    productUnitName: undefined,
    productBarCode: undefined,
    productPrice: undefined,
    stockCount: undefined,
    count: 1,
    totalPrice: undefined,
    remark: undefined,
  };
  tableData.value.push(newRow as any);
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
}

/** 移除库存调拨项 */
function handleRemove(row: StockMoveItemRow) {
  const index = tableData.value.findIndex((item) => item.seq === row.seq);
  if (index !== -1) {
    tableData.value.splice(index, 1);
  }
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
}

/** 处理调出仓库变更 */
async function handleFromWarehouseChange(warehouseId: any, row: any) {
  const warehouse = warehouseOptions.value.find((w) => w.id === warehouseId);
  if (!warehouse) {
    return;
  }
  row.fromWarehouseId = warehouseId;
  // 如果已选择产品，重新获取库存
  if (row.productId) {
    row.stockCount = (await getStockCount(row.productId, warehouseId)) || 0;
  }
  handleRowChange(row);
}

/** 处理调入仓库变更 */
async function handleToWarehouseChange(warehouseId: any, row: any) {
  const warehouse = warehouseOptions.value.find((w) => w.id === warehouseId);
  if (!warehouse) {
    return;
  }
  row.toWarehouseId = warehouseId;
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
  row.stockCount = row.fromWarehouseId
    ? (await getStockCount(productId, row.fromWarehouseId)) || 0
    : (await getStockCount(productId)) || 0;
  row.productPrice = product.minPrice ?? 0;
  row.count = row.count || 1;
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
function initRow(row: StockMoveItemRow) {
  row.totalPrice =
    row.productPrice !== null &&
    row.productPrice !== undefined &&
    row.count !== null &&
    row.count !== undefined
      ? (multiplyAmount(row.productPrice, row.count) ?? 0)
      : undefined;
}

/** 校验库存调拨项 */
function validate() {
  if (tableData.value.length === 0) {
    throw new Error('调拨项列表不能为空');
  }
  for (let i = 0; i < tableData.value.length; i++) {
    const item = tableData.value[i];
    if (item) {
      if (!item.fromWarehouseId) {
        throw new Error(`第 ${i + 1} 行：调出仓库不能为空`);
      }
      if (!item.toWarehouseId) {
        throw new Error(`第 ${i + 1} 行：调入仓库不能为空`);
      }
      if (!item.productId) {
        throw new Error(`第 ${i + 1} 行：产品不能为空`);
      }
      if (!item.count || item.count <= 0) {
        throw new Error(`第 ${i + 1} 行：产品数量不能为空`);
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
    <template #fromWarehouseId="{ row }">
      <ElSelect
        v-model="row.fromWarehouseId"
        class="w-full"
        placeholder="请选择调出仓库"
        filterable
        :disabled="disabled"
        @change="handleFromWarehouseChange($event, row)"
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
    <template #toWarehouseId="{ row }">
      <ElSelect
        v-model="row.toWarehouseId"
        class="w-full"
        placeholder="请选择调入仓库"
        filterable
        :disabled="disabled"
        @change="handleToWarehouseChange($event, row)"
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
            label: '添加调拨产品',
            type: 'default',
            onClick: handleAdd,
          },
          {
            label: '导入明细',
            type: 'default',
            auth: ['erp:stock-move:create'],
            onClick: () => emit('import'),
          },
        ]"
      />
    </template>
  </Grid>
</template>
