<!-- 产品列表：用于【商机】【合同】详情中，展示它们关联的产品列表 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmBusinessProductRespVO } from '#/api/crm/business';
import type { CrmContractProductRespVO } from '#/api/crm/contract';

import { ref } from 'vue';

import { BizTypeEnum } from '@vben/constants';
import { formatPercent, formatYuan } from '@vben/utils';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getBusiness } from '#/api/crm/business';
import { getContract } from '#/api/crm/contract';

import { useDetailListColumns } from './data';

const props = defineProps<{
  bizId: number; // 业务编号
  bizType: BizTypeEnum; // 业务类型
}>();

const discountPercent = ref(0);
const totalProductPrice = ref(0);
const totalPrice = ref<number>(); // 实际金额，取接口返回的舍入结果

const [Grid] = useVbenVxeGrid({
  gridOptions: {
    columns: useDetailListColumns(props.bizType === BizTypeEnum.CRM_BUSINESS),
    height: 600,
    pagerConfig: {
      enabled: false,
    },
    proxyConfig: {
      ajax: {
        query: async (_params) => {
          const data =
            props.bizType === BizTypeEnum.CRM_BUSINESS
              ? await getBusiness(props.bizId)
              : await getContract(props.bizId);
          discountPercent.value = data.discountPercent ?? 0;
          totalProductPrice.value = data.totalProductPrice ?? 0;
          totalPrice.value = data.totalPrice;
          return data.products;
        },
      },
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
    keepSource: true,
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
  } as VxeTableGridOptions<CrmBusinessProductRespVO | CrmContractProductRespVO>,
});
</script>

<template>
  <div>
    <Grid />
    <div class="flex flex-col items-end justify-end">
      <span class="ml-4 font-bold text-red-500">
        {{ `产品总金额：${formatYuan(totalProductPrice)}元` }}
      </span>
      <span class="font-bold text-red-500">
        {{ `整单折扣：${formatPercent(discountPercent)}%` }}
      </span>
      <span class="font-bold text-red-500">
        {{
          `实际金额：${totalPrice == null ? '' : `${formatYuan(totalPrice)}元`}`
        }}
      </span>
    </div>
  </div>
</template>
