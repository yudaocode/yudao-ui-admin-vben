<script lang="ts" setup>
import type { FinanceReceiptItemRow } from '../data';

import type { ErpSaleOutRespVO } from '#/api/erp/sale/out';
import type { ErpSaleReturnRespVO } from '#/api/erp/sale/return';

import { computed, nextTick, ref, watch } from 'vue';

import { ErpBizType } from '@vben/constants';
import { fenToYuan, formatFenToYuan, formatYuan, yuanToFen } from '@vben/utils';

import { ElInput, ElInputNumber, ElMessage } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';

import { useFormItemColumns } from '../data';
import SaleOutSelect from './sale-out-select.vue';
import SaleReturnSelect from './sale-return-select.vue';

interface Props {
  items?: FinanceReceiptItemRow[];
  customerId?: number;
  disabled?: boolean;
  discountPrice?: number;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  customerId: undefined,
  disabled: false,
  discountPrice: 0,
});

const emit = defineEmits<{
  'update:items': [items: FinanceReceiptItemRow[]];
  'update:receiptPrice': [receiptPrice: number];
  'update:totalPrice': [totalPrice: number];
}>();

const tableData = ref<FinanceReceiptItemRow[]>([]);

const summaries = computed(() => {
  return {
    totalPrice: tableData.value.reduce(
      (sum, item) => sum + (item.totalPrice || 0),
      0,
    ),
    receiptedPrice: tableData.value.reduce(
      (sum, item) => sum + (item.receiptedPrice || 0),
      0,
    ),
    receiptPrice: tableData.value.reduce(
      (sum, item) => sum + (item.receiptPrice || 0),
      0,
    ),
  };
});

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

watch(
  () => props.items,
  async (items) => {
    if (!items) {
      return;
    }
    tableData.value = [...items];
    await nextTick(); // 特殊：保证 gridApi 已经初始化
    await gridApi.grid.reloadData(tableData.value);
  },
  {
    immediate: true,
  },
);

watch(
  () => [tableData.value, props.discountPrice],
  () => {
    const receiptPrice = tableData.value.reduce(
      (prev, curr) => prev + (curr.receiptPrice || 0),
      0,
    );
    const finalReceiptPrice = receiptPrice - (props.discountPrice || 0);
    // 通知父组件更新
    emit('update:totalPrice', receiptPrice);
    emit('update:receiptPrice', finalReceiptPrice);
  },
  { deep: true },
);

const saleOutSelectRef = ref<InstanceType<typeof SaleOutSelect>>();
const saleReturnSelectRef = ref<InstanceType<typeof SaleReturnSelect>>();

/** 打开销售出库单选择 */
function handleOpenSaleOut() {
  if (!props.customerId) {
    ElMessage.error('请选择客户');
    return;
  }
  saleOutSelectRef.value?.open(props.customerId);
}

/** 判断单据是否已添加，业务类型和编号都相同才是同一单据 */
function hasItem(bizType: number, bizId?: number) {
  return tableData.value.some(
    (item) => item.bizType === bizType && item.bizId === bizId,
  );
}

/** 添加销售出库单 */
function handleAddSaleOut(rows: ErpSaleOutRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.SALE_OUT, row.id)) {
      ElMessage.warning(`销售出库单 ${row.no} 已添加`);
      return;
    }
    const totalPrice = row.totalPrice ?? 0;
    const receiptedPrice = row.receiptPrice ?? 0;
    const newItem: FinanceReceiptItemRow = {
      bizId: row.id ?? 0,
      bizType: ErpBizType.SALE_OUT,
      bizNo: row.no ?? '',
      totalPrice,
      receiptedPrice,
      receiptPrice: fenToYuan(
        yuanToFen(totalPrice) - yuanToFen(receiptedPrice),
      ),
      remark: undefined,
    };
    tableData.value.push(newItem);
  });
  emit('update:items', [...tableData.value]);
}

/** 打开销售退货单选择 */
function handleOpenSaleReturn() {
  if (!props.customerId) {
    ElMessage.error('请选择客户');
    return;
  }
  saleReturnSelectRef.value?.open(props.customerId);
}

/** 添加销售退货单 */
function handleAddSaleReturn(rows: ErpSaleReturnRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.SALE_RETURN, row.id)) {
      ElMessage.warning(`销售退货单 ${row.no} 已添加`);
      return;
    }
    const totalPrice = row.totalPrice ?? 0;
    const refundPrice = row.refundPrice ?? 0;
    const newItem: FinanceReceiptItemRow = {
      bizId: row.id ?? 0,
      bizType: ErpBizType.SALE_RETURN,
      bizNo: row.no ?? '',
      totalPrice: -totalPrice,
      receiptedPrice: -refundPrice,
      receiptPrice: fenToYuan(yuanToFen(refundPrice) - yuanToFen(totalPrice)),
      remark: undefined,
    };
    tableData.value.push(newItem);
  });
  emit('update:items', [...tableData.value]);
}

/** 查找收款项，已保存的按明细编号，未保存的按来源单据 */
function findItemIndex(row: any) {
  return tableData.value.findIndex((item) =>
    row.id
      ? item.id === row.id
      : item.bizType === row.bizType && item.bizId === row.bizId,
  );
}

/** 移除收款项 */
function handleRemove(row: any) {
  const index = findItemIndex(row);
  if (index !== -1) {
    tableData.value.splice(index, 1);
  }
  // 通知父组件更新
  emit('update:items', [...tableData.value]);
}

/** 处理行数据变更 */
function handleRowChange(row: any) {
  const index = findItemIndex(row);
  if (index === -1) {
    tableData.value.push(row);
  } else {
    tableData.value[index] = row;
  }
  emit('update:items', [...tableData.value]);
}

/** 校验收款项 */
function validate() {
  // 检查是否有明细
  if (tableData.value.length === 0) {
    throw new Error('请添加收款明细');
  }
  // 检查每行的收款金额
  for (let i = 0; i < tableData.value.length; i++) {
    const item = tableData.value[i];
    if (item?.receiptPrice === undefined || item.receiptPrice === null) {
      throw new Error(`第 ${i + 1} 行：请输入本次收款金额`);
    }
    const receiptPrice = yuanToFen(item.receiptPrice);
    // 已保存收款项的已收金额是保存时的快照，只按应收金额限制，累计由后端校验
    const limitPrice =
      yuanToFen(item.totalPrice) -
      (item.id ? 0 : yuanToFen(item.receiptedPrice));
    if (item.bizType === ErpBizType.SALE_RETURN) {
      if (receiptPrice > 0 || receiptPrice < limitPrice) {
        throw new Error(
          `第 ${i + 1} 行：本次收款应在 ${formatFenToYuan(limitPrice)} 到 0 之间`,
        );
      }
    } else if (receiptPrice < 0 || receiptPrice > limitPrice) {
      throw new Error(
        `第 ${i + 1} 行：本次收款应在 0 到 ${formatFenToYuan(limitPrice)} 之间`,
      );
    }
  }
}

defineExpose({ validate });
</script>

<template>
  <div>
    <Grid class="w-full">
      <template #receiptPrice="{ row }">
        <ElInputNumber
          v-model="row.receiptPrice"
          :precision="2"
          :disabled="disabled"
          placeholder="请输入本次收款"
          controls-position="right"
          class="!w-full"
          @change="handleRowChange(row)"
        />
      </template>
      <template #remark="{ row }">
        <ElInput
          v-model="row.remark"
          :disabled="disabled"
          placeholder="请输入备注"
          @change="handleRowChange(row)"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '删除',
              type: 'danger',
              link: true,
              popConfirm: {
                title: '确认删除该收款明细吗？',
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
              <span> 合计收款：{{ formatYuan(summaries.totalPrice) }} </span>
              <span>
                已收金额：{{ formatYuan(summaries.receiptedPrice) }}
              </span>
              <span>
                本次收款：
                {{ formatYuan(summaries.receiptPrice) }}
              </span>
            </div>
          </div>
        </div>
        <TableAction
          v-if="!disabled"
          class="mt-2 flex justify-center"
          :actions="[
            {
              label: '添加销售出库单',
              type: 'default',
              onClick: handleOpenSaleOut,
            },
            {
              label: '添加销售退货单',
              type: 'default',
              onClick: handleOpenSaleReturn,
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 销售出库单选择组件 -->
    <SaleOutSelect ref="saleOutSelectRef" @success="handleAddSaleOut" />
    <!-- 销售退货单选择组件 -->
    <SaleReturnSelect
      ref="saleReturnSelectRef"
      @success="handleAddSaleReturn"
    />
  </div>
</template>
