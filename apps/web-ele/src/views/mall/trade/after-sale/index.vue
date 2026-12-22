<!-- 售后列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AfterSalePageItemRespVO } from '#/api/mall/trade/after-sale';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getStringDictOptions } from '@vben/hooks';

import { ElButton, ElImage, ElTabs, ElTag } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAfterSalePage } from '#/api/mall/trade/after-sale';

import { useGridColumns, useGridFormSchema } from './data';

const { push } = useRouter();

const statusTabs = ref([
  {
    label: '全部',
    value: '0',
  },
]);
const statusTab = ref(statusTabs.value[0]!.value);

/** 查看售后详情 */
function handleOpenAfterSaleDetail(row: AfterSalePageItemRespVO) {
  push({ name: 'TradeAfterSaleDetail', params: { id: row.id } });
}

/** 查看订单详情 */
function handleOpenOrderDetail(row: AfterSalePageItemRespVO) {
  push({ name: 'TradeOrderDetail', params: { id: row.orderId } });
}

/** 切换售后状态 */
function handleChangeStatus(key: number | string) {
  statusTab.value = key.toString();
  gridApi.reload();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    handleReset: async () => {
      await gridApi.formApi.reset();
      statusTab.value = '0';
      await gridApi.formApi.submit();
    },
    schema: useGridFormSchema(),
  },
  gridOptions: {
    cellConfig: {
      height: 60,
    },
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getAfterSalePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            status:
              statusTab.value === '0' ? undefined : Number(statusTab.value),
          }),
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<AfterSalePageItemRespVO>,
});

/** 初始化 */
onMounted(() => {
  for (const dict of getStringDictOptions(DICT_TYPE.TRADE_AFTER_SALE_STATUS)) {
    statusTabs.value.push({
      label: dict.label,
      value: dict.value.toString(),
    });
  }
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【交易】售后退款"
        url="https://doc.iocoder.cn/mall/trade-aftersale/"
      />
    </template>

    <Grid>
      <template #toolbar-actions>
        <ElTabs
          v-model="statusTab"
          class="w-full"
          @tab-change="handleChangeStatus"
        >
          <ElTabs.TabPane
            v-for="tab in statusTabs"
            :key="tab.value"
            :label="tab.label"
            :name="tab.value"
          />
        </ElTabs>
      </template>
      <template #orderNo="{ row }">
        <ElButton type="primary" link @click="handleOpenOrderDetail(row)">
          {{ row.orderNo }}
        </ElButton>
      </template>
      <template #productInfo="{ row }">
        <div class="flex items-start gap-2 text-left">
          <ElImage
            v-if="row.picUrl"
            :src="row.picUrl"
            style="width: 40px; height: 40px"
            :preview-src-list="[row.picUrl]"
          />
          <div class="flex flex-1 flex-col gap-1">
            <span class="text-sm">{{ row.spuName }}</span>
            <div class="mt-1 flex flex-wrap gap-1">
              <ElTag
                v-for="property in row.properties"
                :key="property.propertyId!"
                size="small"
                type="info"
              >
                {{ property.propertyName }}: {{ property.valueName }}
              </ElTag>
            </div>
          </div>
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '处理退款',
              type: 'primary',
              link: true,
              onClick: handleOpenAfterSaleDetail.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
