<script lang="ts" setup>
import type { PurchaseOrderItemRow } from '../data';

import type { ErpProductRespVO } from '#/api/erp/product/product';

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
import { buildStatusOptions } from '#/utils/format';

import { useFormItemColumns } from '../data';

interface Props {
  items?: PurchaseOrderItemRow[];
  disabled?: boolean;
  discountPercent?: number;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  disabled: false,
  discountPercent: 0,
});

const emit = defineEmits<{
  import: [];
  'update:discountPrice': [discountPrice: number | undefined];
  'update:items': [items: PurchaseOrderItemRow[]];
  'update:totalPrice': [totalPrice: number];
}>();

const tableData = ref<PurchaseOrderItemRow[]>([]);
const productOptions = ref<(ErpProductRespVO & { disabled: boolean })[]>([]);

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

watch(
  () => [tableData.value, props.discountPercent],
  () => {
    const totalPrice = tableData.value.reduce(
      (prev, curr) => prev + (curr.totalPrice || 0),
      0,
    );
    const discountPrice =
      props.discountPercent === null || props.discountPercent === undefined
        ? 0
        : multiplyAmount(totalPrice, percentToRatio(props.discountPercent));
    const finalTotalPrice = totalPrice - discountPrice!;
    // 通知父组件更新
    emit('update:discountPrice', discountPrice);
    emit('update:totalPrice', finalTotalPrice);
  },
  { deep: true },
);

/** 添加采购订单项 */
function handleAdd() {
  const newRow = {
    id: undefined,
    productId: undefined,
    productUnitName: undefined,
    productBarCode: undefined,
    productPrice: undefined,
    stockCount: undefined,
    count: 1,
    totalProductPrice: undefined,
    taxPercent: 0,
    taxPrice: undefined,
    totalPrice: undefined,
    remark: undefined,
  };
  tableData.value.push(newRow);
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
}

/** 移除采购订单项 */
function handleRemove(row: PurchaseOrderItemRow) {
  // TODO @芋艿
  const index = tableData.value.findIndex((item) => item.seq === row.seq);
  if (index !== -1) {
    tableData.value.splice(index, 1);
  }
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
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
  row.stockCount = (await getStockCount(productId)) || 0;
  row.productPrice = product.purchasePrice || 0;
  row.count = row.count || 1;
  handleRowChange(row);
}

/** 处理行数据变更 */
function handleRowChange(row: any) {
  // TODO @芋艿
  const index = tableData.value.findIndex((item) => item.seq === row.seq);
  if (index === -1) {
    tableData.value.push(row);
  } else {
    tableData.value[index] = row;
  }
  emit('update:items', [...tableData.value]);
}

/** 初始化行数据 */
function initRow(row: PurchaseOrderItemRow) {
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

/** 校验采购订单项 */
function validate() {
  for (let i = 0; i < tableData.value.length; i++) {
    const item = tableData.value[i];
    if (item) {
      if (!item.productId) {
        throw new Error(`第 ${i + 1} 行：产品不能为空`);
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
  productOptions.value = buildStatusOptions(await getSimpleProductList());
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
    <template #productId="{ row }">
      <ElSelect
        v-model="row.productId"
        placeholder="请选择产品"
        filterable
        class="w-full"
        @change="handleProductChange($event, row)"
      >
        <ElOption
          v-for="item in productOptions"
          :key="item.id"
          :label="item.name"
          :value="item.id!"
          :disabled="item.disabled"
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
      <TableAction
        v-if="!disabled"
        class="mt-2 flex justify-center"
        :actions="[
          {
            label: '添加采购产品',
            type: 'default',
            onClick: handleAdd,
          },
          {
            label: '导入明细',
            type: 'default',
            auth: ['erp:purchase-order:create'],
            onClick: () => emit('import'),
          },
        ]"
      />
    </template>
  </Grid>
</template>
