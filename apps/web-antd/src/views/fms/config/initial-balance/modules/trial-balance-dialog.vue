<script lang="ts" setup>
import type { TableColumnsType } from 'ant-design-vue';

import type { FmsTrialBalanceRespVO } from '#/api/fms/config/initial-balance';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { Button, Result, Table } from 'ant-design-vue';

import { getTrialBalance } from '#/api/fms/config/initial-balance';
import { formatFmsAmount } from '#/views/fms/utils';

defineOptions({ name: 'FmsTrialBalanceDialog' });

const result = ref<FmsTrialBalanceRespVO>();

const rows = computed(() =>
  result.value
    ? [
        {
          name: '期初余额（综合本位币）',
          debitAmount: formatFmsAmount(result.value.openingDebitAmount),
          creditAmount: formatFmsAmount(result.value.openingCreditAmount),
          differenceAmount: formatFmsAmount(
            result.value.openingDifferenceAmount,
          ),
        },
        {
          name: '累计发生额（综合本位币）',
          debitAmount: formatFmsAmount(result.value.yearDebitAmount),
          creditAmount: formatFmsAmount(result.value.yearCreditAmount),
          differenceAmount: formatFmsAmount(result.value.yearDifferenceAmount),
        },
      ]
    : [],
);

const columns: TableColumnsType = [
  { title: '项目', dataIndex: 'name', minWidth: 180 },
  { title: '借方', dataIndex: 'debitAmount', align: 'right', minWidth: 130 },
  { title: '贷方', dataIndex: 'creditAmount', align: 'right', minWidth: 130 },
  {
    title: '差额',
    dataIndex: 'differenceAmount',
    align: 'right',
    minWidth: 130,
  },
];

const [Modal, modalApi] = useVbenModal({
  showCancelButton: false,
  showConfirmButton: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      result.value = undefined;
      return;
    }
    const data = modalApi.getData() as { accountSetId: number };
    if (!data?.accountSetId) {
      return;
    }
    modalApi.lock();
    try {
      result.value = await getTrialBalance(data.accountSetId);
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="试算平衡" class="w-[680px]">
    <Result
      v-if="result"
      :status="result?.balanced ? 'success' : 'warning'"
      :title="result?.balanced ? '期初余额试算平衡' : '期初余额试算不平衡'"
      :sub-title="
        result?.balanced
          ? '借贷金额相等，可以开始记账'
          : '请检查期初余额和累计发生额'
      "
    />
    <Table
      bordered
      :columns="columns"
      :data-source="rows"
      :pagination="false"
      row-key="name"
    />
    <template #footer>
      <Button type="primary" @click="modalApi.close()">我知道了</Button>
    </template>
  </Modal>
</template>
