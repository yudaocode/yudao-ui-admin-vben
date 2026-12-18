<!-- 客户统计页 -->
<script lang="ts" setup>
import type { EchartsUIType } from '@vben/plugins/echarts';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  CrmStatisticsCustomerSummaryByUserRespVO,
  CrmStatisticsFollowUpSummaryByTypeRespVO,
} from '#/api/crm/statistics/customer';

import { onMounted, ref } from 'vue';

import { ContentWrap, Page } from '@vben/common-ui';
import { EchartsUI, useEcharts } from '@vben/plugins/echarts';
import { formatRatioAsPercent } from '@vben/utils';

import { ElTabPane, ElTabs } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getChartDatas, getDatas } from '#/api/crm/statistics/customer';
import { $t } from '#/locales';

import { getChartOptions } from './chart-options';
import { customerTabs, useGridColumns, useGridFormSchema } from './data';

const activeTabName = ref('customerSummary');
const chartRef = ref<EchartsUIType>();
const { renderEcharts } = useEcharts(chartRef);

const [QueryForm, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  schema: useGridFormSchema(),
  showCollapseButton: true,
  submitButtonOptions: {
    content: $t('common.query'),
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-2',
  handleSubmit: async () => {
    await handleTabChange(activeTabName.value);
  },
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(activeTabName.value),
    height: 'auto',
    keepSource: true,
    pagerConfig: {
      enabled: false,
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<CrmStatisticsCustomerSummaryByUserRespVO>,
});

/** 切换页签并加载统计数据 */
async function handleTabChange(key: any) {
  activeTabName.value = key;
  gridApi.setGridOptions({
    columns: useGridColumns(key),
  });
  const queryParams = await formApi.getValues();
  const [chartData, tableData] = await Promise.all([
    getChartDatas(activeTabName.value, queryParams),
    getDatas(activeTabName.value, queryParams),
  ]);
  await renderEcharts(getChartOptions(activeTabName.value, chartData));
  await gridApi.grid.reloadData(
    activeTabName.value === 'followUpType'
      ? calculateFollowUpTypePortion(
          tableData as CrmStatisticsFollowUpSummaryByTypeRespVO[],
        )
      : tableData,
  );
}

/** 计算各跟进方式的跟进次数占比 */
function calculateFollowUpTypePortion(
  list: CrmStatisticsFollowUpSummaryByTypeRespVO[],
) {
  const totalCount = list.reduce(
    (sum, item) => sum + item.followUpRecordCount,
    0,
  );
  return list.map((item) => ({
    ...item,
    portion: formatRatioAsPercent(item.followUpRecordCount, totalCount),
  }));
}

/** 初始化 */
onMounted(() => {
  handleTabChange(activeTabName.value);
});
</script>

<template>
  <Page auto-content-height>
    <ContentWrap>
      <QueryForm />
      <ElTabs
        v-model="activeTabName"
        class="w-full"
        @tab-change="handleTabChange"
      >
        <ElTabPane
          v-for="item in customerTabs"
          :key="item.key"
          :label="item.tab"
          :name="item.key"
        />
      </ElTabs>
      <EchartsUI class="mb-20 h-full w-full" ref="chartRef" />
      <Grid />
    </ContentWrap>
  </Page>
</template>
