<!-- AI 用量分析：明细 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiUsageDetailRespVO, AiUsageReqVO } from '#/api/ai/usage';

import { computed, ref } from 'vue';

import { AiUsageDimensionEnum } from '@vben/constants';

import { ElCard, ElEmpty, ElTabPane, ElTabs, ElTooltip } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getUsagePage } from '#/api/ai/usage';
import { formatUsageCacheCoverage, formatUsageRate } from '#/views/ai/utils';

import { useDetailColumns } from '../data';

defineOptions({ name: 'AiUsageDetailTable' });

const props = defineProps<{
  queryParams: AiUsageReqVO; // 搜索条件
}>();

const dimension = ref<string>(AiUsageDimensionEnum.USER); // 明细维度
const queryLoading = ref(false);
const error = ref(false); // 是否加载失败

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useDetailColumns(dimension.value),
    keepSource: true,
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async ({ page }) => {
          queryLoading.value = true;
          error.value = false;
          try {
            return await getUsagePage({
              ...props.queryParams,
              dimension: dimension.value,
              pageNo: page.currentPage,
              pageSize: page.pageSize,
            });
          } catch {
            error.value = true;
            return {
              list: [],
              total: 0,
            };
          } finally {
            queryLoading.value = false;
          }
        },
      },
    },
    rowConfig: {
      isHover: true,
    },
    toolbarConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<AiUsageDetailRespVO>,
});

const loading = computed(
  () => queryLoading.value || Boolean(gridApi.grid?.reactData?.tableLoading),
);

/** 重新搜索：回到第 1 页 */
async function loadData() {
  if (loading.value) {
    return;
  }
  await gridApi.reload();
}

/** 切换维度：先清空旧维度的数据，避免旧行套用新维度的列 */
async function handleDimensionChange(value: any) {
  if (loading.value) {
    return;
  }
  dimension.value = String(value);
  gridApi.setGridOptions({
    columns: useDetailColumns(dimension.value),
  });
  await gridApi.grid?.reloadData([]);
  await gridApi.reload();
}

defineExpose({ loadData, loading });
</script>

<template>
  <!-- 明细：时间范围与筛选同上，不提供导出 -->
  <ElCard shadow="never">
    <ElTabs
      :model-value="dimension"
      class="mb-2"
      @tab-change="handleDimensionChange"
    >
      <ElTabPane
        label="按用户"
        :name="AiUsageDimensionEnum.USER"
        :disabled="loading"
      />
      <ElTabPane
        label="按 Agent"
        :name="AiUsageDimensionEnum.AGENT"
        :disabled="loading"
      />
      <ElTabPane
        label="按模型"
        :name="AiUsageDimensionEnum.MODEL"
        :disabled="loading"
      />
      <ElTabPane
        label="按日期"
        :name="AiUsageDimensionEnum.DATE"
        :disabled="loading"
      />
    </ElTabs>
    <Grid>
      <template #cacheHitRate="{ row }">
        <ElTooltip
          v-if="formatUsageCacheCoverage(row)"
          :content="formatUsageCacheCoverage(row)"
          placement="top"
        >
          <span>{{ formatUsageRate(row.cacheHitRate) }}</span>
        </ElTooltip>
        <span v-else>{{ formatUsageRate(row.cacheHitRate) }}</span>
      </template>
      <template #empty>
        <ElEmpty
          :description="
            error
              ? '明细暂不可用，请稍后重试'
              : '范围内暂无记录，请调整筛选条件'
          "
          :image-size="80"
        />
      </template>
    </Grid>
  </ElCard>
</template>
