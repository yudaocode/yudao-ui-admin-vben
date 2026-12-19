<script lang="ts" setup>
import type { FinancePaymentItemRow } from '../data';

import type { ErpPurchaseInRespVO } from '#/api/erp/purchase/in';
import type { ErpPurchaseReturnRespVO } from '#/api/erp/purchase/return';

import { computed, nextTick, ref, watch } from 'vue';

import { ErpBizType } from '@vben/constants';
import { fenToYuan, formatFenToYuan, formatYuan, yuanToFen } from '@vben/utils';

import { ElInput, ElInputNumber, ElMessage } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';

import { useFormItemColumns } from '../data';
import PurchaseInSelect from './purchase-in-select.vue';
import PurchaseReturnSelect from './purchase-return-select.vue';

interface Props {
  items?: FinancePaymentItemRow[];
  supplierId?: number;
  disabled?: boolean;
  discountPrice?: number;
}

const props = withDefaults(defineProps<Props>(), {
  items: () => [],
  supplierId: undefined,
  disabled: false,
  discountPrice: 0,
});

const emit = defineEmits<{
  'update:items': [items: FinancePaymentItemRow[]];
  'update:paymentPrice': [paymentPrice: number];
  'update:totalPrice': [totalPrice: number];
}>();

const tableData = ref<FinancePaymentItemRow[]>([]);

const summaries = computed(() => {
  return {
    totalPrice: tableData.value.reduce(
      (sum, item) => sum + (item.totalPrice || 0),
      0,
    ),
    paidPrice: tableData.value.reduce(
      (sum, item) => sum + (item.paidPrice || 0),
      0,
    ),
    paymentPrice: tableData.value.reduce(
      (sum, item) => sum + (item.paymentPrice || 0),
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
    const paymentPrice = tableData.value.reduce(
      (prev, curr) => prev + (curr.paymentPrice || 0),
      0,
    );
    const finalPaymentPrice = paymentPrice - (props.discountPrice || 0);
    // 通知父组件更新
    emit('update:totalPrice', paymentPrice);
    emit('update:paymentPrice', finalPaymentPrice);
  },
  { deep: true },
);

const purchaseInSelectRef = ref<InstanceType<typeof PurchaseInSelect>>();
const purchaseReturnSelectRef =
  ref<InstanceType<typeof PurchaseReturnSelect>>();

/** 打开采购入库单选择 */
function handleOpenPurchaseIn() {
  if (!props.supplierId) {
    ElMessage.error('请选择供应商');
    return;
  }
  purchaseInSelectRef.value?.open(props.supplierId);
}

/** 判断单据是否已添加，业务类型和编号都相同才是同一单据 */
function hasItem(bizType: number, bizId?: number) {
  return tableData.value.some(
    (item) => item.bizType === bizType && item.bizId === bizId,
  );
}

/** 添加采购入库单 */
function handleAddPurchaseIn(rows: ErpPurchaseInRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.PURCHASE_IN, row.id)) {
      ElMessage.warning(`采购入库单 ${row.no} 已添加`);
      return;
    }
    const totalPrice = row.totalPrice ?? 0;
    const paidPrice = row.paymentPrice ?? 0;
    const newItem: FinancePaymentItemRow = {
      bizId: row.id ?? 0,
      bizType: ErpBizType.PURCHASE_IN,
      bizNo: row.no ?? '',
      totalPrice,
      paidPrice,
      paymentPrice: fenToYuan(yuanToFen(totalPrice) - yuanToFen(paidPrice)),
      remark: undefined,
    };
    tableData.value.push(newItem);
  });
  emit('update:items', [...tableData.value]);
}

/** 打开采购退货单选择 */
function handleOpenPurchaseReturn() {
  if (!props.supplierId) {
    ElMessage.error('请选择供应商');
    return;
  }
  purchaseReturnSelectRef.value?.open(props.supplierId);
}

/** 添加采购退货单 */
function handleAddPurchaseReturn(rows: ErpPurchaseReturnRespVO[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.PURCHASE_RETURN, row.id)) {
      ElMessage.warning(`采购退货单 ${row.no} 已添加`);
      return;
    }
    const totalPrice = row.totalPrice ?? 0;
    const refundPrice = row.refundPrice ?? 0;
    const newItem: FinancePaymentItemRow = {
      bizId: row.id ?? 0,
      bizType: ErpBizType.PURCHASE_RETURN,
      bizNo: row.no ?? '',
      totalPrice: -totalPrice,
      paidPrice: -refundPrice,
      paymentPrice: fenToYuan(yuanToFen(refundPrice) - yuanToFen(totalPrice)),
      remark: undefined,
    };
    tableData.value.push(newItem);
  });
  emit('update:items', [...tableData.value]);
}

/** 查找付款项，已保存的按明细编号，未保存的按来源单据 */
function findItemIndex(row: any) {
  return tableData.value.findIndex((item) =>
    row.id
      ? item.id === row.id
      : item.bizType === row.bizType && item.bizId === row.bizId,
  );
}

/** 移除付款项 */
async function handleRemove(row: any) {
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

/** 校验付款项 */
function validate() {
  // 检查是否有明细
  if (tableData.value.length === 0) {
    throw new Error('请添加付款明细');
  }
  // 检查每行的付款金额
  for (let i = 0; i < tableData.value.length; i++) {
    const item = tableData.value[i];
    if (item?.paymentPrice === undefined || item.paymentPrice === null) {
      throw new Error(`第 ${i + 1} 行：请输入本次付款金额`);
    }
    const paymentPrice = yuanToFen(item.paymentPrice);
    // 已保存付款项的已付金额是保存时的快照，只按应付金额限制，累计由后端校验
    const limitPrice =
      yuanToFen(item.totalPrice) - (item.id ? 0 : yuanToFen(item.paidPrice));
    if (item.bizType === ErpBizType.PURCHASE_RETURN) {
      if (paymentPrice > 0 || paymentPrice < limitPrice) {
        throw new Error(
          `第 ${i + 1} 行：本次付款应在 ${formatFenToYuan(limitPrice)} 到 0 之间`,
        );
      }
    } else if (paymentPrice < 0 || paymentPrice > limitPrice) {
      throw new Error(
        `第 ${i + 1} 行：本次付款应在 0 到 ${formatFenToYuan(limitPrice)} 之间`,
      );
    }
  }
}

defineExpose({ validate });
</script>

<template>
  <div>
    <Grid class="w-full">
      <template #paymentPrice="{ row }">
        <ElInputNumber
          v-model="row.paymentPrice"
          :precision="2"
          :disabled="disabled"
          placeholder="请输入本次付款"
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
                title: '确认删除该付款明细吗？',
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
              <span> 合计付款：{{ formatYuan(summaries.totalPrice) }} </span>
              <span> 已付金额：{{ formatYuan(summaries.paidPrice) }} </span>
              <span>
                本次付款：
                {{ formatYuan(summaries.paymentPrice) }}
              </span>
            </div>
          </div>
        </div>
        <TableAction
          v-if="!disabled"
          class="mt-2 flex justify-center"
          :actions="[
            {
              label: '添加采购入库单',
              type: 'default',
              onClick: handleOpenPurchaseIn,
            },
            {
              label: '添加采购退货单',
              type: 'default',
              onClick: handleOpenPurchaseReturn,
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 采购入库单选择组件 -->
    <PurchaseInSelect
      ref="purchaseInSelectRef"
      @success="handleAddPurchaseIn"
    />
    <!-- 采购退货单选择组件 -->
    <PurchaseReturnSelect
      ref="purchaseReturnSelectRef"
      @success="handleAddPurchaseReturn"
    />
  </div>
</template>
