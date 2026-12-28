<script lang="ts" setup>
import type { ReportRow } from '../data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsProjectWorkLogReportRespVO } from '#/api/pms/pm/workitem/worklog';

import { computed, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';

import dayjs from 'dayjs';
import { ElAlert, ElButton, ElEmpty } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getProjectWorkItemWorkLogReport } from '#/api/pms/pm/workitem/worklog';
import { WorkItemDetail } from '#/views/pms/pm/workitem/detail/components';

import { useGridColumns, useGridFormSchema } from '../data';

defineOptions({ name: 'PmsProjectWorkLog' });

const props = defineProps<{
  editable: boolean;
  projectId: number;
  projectType: number;
}>();

const [WorkItemDetailDrawer, workItemDetailDrawerApi] = useVbenDrawer({
  connectedComponent: WorkItemDetail,
});
const report = ref<PmsProjectWorkLogReportRespVO>({
  dates: [],
  totalHours: 0,
  groups: [],
}); // 工时统计报表
const tableRows = computed<ReportRow[]>(() =>
  report.value.groups.map((group) => ({
    rowKey: `group-${group.iterationId || 0}`,
    workItemId: 0,
    serialNumber: 0,
    name: group.iterationName,
    type: 0,
    totalHours: group.totalHours,
    dailyHours: {},
    group: true,
    children: group.items.map((item) => ({
      ...item,
      rowKey: `item-${item.workItemId}`,
    })),
  })),
); // 工时统计表格树形行

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 切换日期范围时直接查询 */
async function handleCreateTimeChange() {
  await gridApi.formApi.submit();
}

/** 查看工作项详情 */
function handleDetail(row: ReportRow) {
  workItemDetailDrawerApi.setData({ id: row.workItemId }).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(handleCreateTimeChange),
    submitOnEnter: true,
  },
  gridOptions: {
    columns: useGridColumns([]),
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async (_, formValues) => {
          // 结束日归一为当天最后一刻，避免漏查结束日当天的工时
          const createTime: [string, string] = [
            formValues.createTime[0],
            dayjs(formValues.createTime[1])
              .endOf('day')
              .format('YYYY-MM-DD HH:mm:ss'),
          ];
          report.value = await getProjectWorkItemWorkLogReport({
            projectId: props.projectId,
            createTime,
            iterationName: formValues.iterationName || undefined,
          });
          // 日期列跟随报表的日期范围动态生成
          gridApi.setGridOptions({
            columns: useGridColumns(report.value.dates),
          });
          return {
            list: tableRows.value,
            total: tableRows.value.length,
          };
        },
      },
    },
    rowConfig: {
      keyField: 'rowKey',
      isHover: true,
    },
    toolbarConfig: { refresh: true, search: true },
    treeConfig: {
      childrenField: 'children',
      expandAll: true,
    },
  } as VxeTableGridOptions<ReportRow>,
});

defineExpose({ refresh: handleRefresh });
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- 工时汇总 -->
    <ElAlert
      class="!mb-3 shrink-0"
      :closable="false"
      :title="`当前范围累计登记 ${report.totalHours} 小时`"
      type="info"
    />

    <!-- 列表 -->
    <Grid class="min-h-[320px] flex-1">
      <template #name="{ row }">
        <span v-if="row.group" class="font-semibold">{{ row.name }}</span>
        <ElButton v-else link type="primary" @click="handleDetail(row)">
          #{{ row.serialNumber }} {{ row.name }}
        </ElButton>
      </template>
      <template #empty>
        <ElEmpty description="当前范围暂无工时记录" />
      </template>
    </Grid>
  </div>
  <!-- 工作项详情 -->
  <WorkItemDetailDrawer @success="handleRefresh" />
</template>
