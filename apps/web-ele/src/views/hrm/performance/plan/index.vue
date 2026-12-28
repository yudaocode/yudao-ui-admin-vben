<!-- KPI 考核列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmPerformancePlanRespVO } from '#/api/hrm/performance/plan';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, DocAlert, Page } from '@vben/common-ui';

import { ElMessage, ElTabPane, ElTabs, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  archivePerformancePlan,
  deletePerformancePlan,
  getPerformancePlanPage,
  getPerformancePlanStatusCount,
  openPerformancePlanScoring,
  startPerformancePlanInterview,
  terminatePerformancePlan,
} from '#/api/hrm/performance/plan';
import { $t } from '#/locales';

import {
  formatStageCountLabel,
  HrmPerformancePlanStatus,
  useGridColumns,
  useGridFormSchema,
  useStatusTabs,
} from './data';

defineOptions({ name: 'HrmPerformancePlan' });

const router = useRouter();
const statusCount = ref<Record<number, number>>({});
const activeStatus = ref<number>(HrmPerformancePlanStatus.NOT_STARTED);

/** 获取各阶段人数 */
function getStageCountList(plan: HrmPerformancePlanRespVO) {
  return Object.entries(plan.stageCountMap || {})
    .map(([stageType, count]) => ({ stageType: Number(stageType), count }))
    .filter((item) => item.count > 0)
    .toSorted((left, right) => left.stageType - right.stageType);
}

/** 加载各状态计划数 */
async function loadStatusCount(formValues?: Record<string, unknown>) {
  statusCount.value = await getPerformancePlanStatusCount({
    pageNo: 1,
    pageSize: 10,
    name: formValues?.name as string,
  });
}

/** 刷新列表和状态统计 */
function handleRefresh() {
  gridApi.query();
  loadStatusCount(gridApi.formApi?.getLatestSubmissionValues?.());
}

/** 新增、编辑或查看绩效计划 */
function handleForm(type: string, id?: number) {
  router.push({ name: 'HrmPerformancePlanForm', query: { type, id } });
}

/** 查看绩效计划详情 */
function openDetail(id: number, tab?: string) {
  router.push({
    name: 'HrmPerformancePlanDetail',
    params: { id },
    query: tab ? { tab } : undefined,
  });
}

/** 删除绩效计划 */
async function handleDelete(plan: HrmPerformancePlanRespVO) {
  try {
    await confirm(`确认删除绩效计划"${plan.name}"？`);
  } catch {
    return;
  }
  await deletePerformancePlan(plan.id!);
  ElMessage.success($t('ui.actionMessage.deleteSuccess'));
  handleRefresh();
}

/** 执行绩效计划操作 */
async function handleAction(
  plan: HrmPerformancePlanRespVO,
  action: 'archive' | 'interview' | 'score' | 'terminate',
) {
  const actionName = {
    score: '开始评分',
    interview: '发起绩效面谈',
    archive: '归档',
    terminate: '终止考核',
  }[action];
  try {
    await confirm(`确认${actionName}"${plan.name}"？`);
  } catch {
    return;
  }
  if (action === 'score') {
    await openPerformancePlanScoring(plan.id!);
  } else if (action === 'interview') {
    await startPerformancePlanInterview(plan.id!);
  } else if (action === 'archive') {
    await archivePerformancePlan(plan.id!);
  } else {
    await terminatePerformancePlan(plan.id!);
  }
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
}

/** 构建行操作 */
function buildActions(row: HrmPerformancePlanRespVO) {
  const actions: Record<string, unknown>[] = [
    {
      label: '查看考核设置',
      type: 'primary',
      link: true,
      onClick: () => handleForm('view', row.id),
    },
  ];
  if (row.status === HrmPerformancePlanStatus.NOT_STARTED) {
    actions.push(
      {
        label: '删除考核',
        type: 'danger',
        link: true,
        auth: ['hrm:performance:plan:delete'],
        popConfirm: {
          title: `确认删除"${row.name}"？`,
          confirm: () => handleDelete(row),
        },
      },
      {
        label: '检查并开启考核',
        type: 'primary',
        link: true,
        auth: ['hrm:performance:plan:update'],
        onClick: () => openDetail(row.id!, 'employees'),
      },
    );
  }
  if (row.status === HrmPerformancePlanStatus.RUNNING) {
    if (row.scoringReady) {
      actions.push({
        label: '开始评分',
        type: 'primary',
        link: true,
        auth: ['hrm:performance:plan:update'],
        onClick: () => handleAction(row, 'score'),
      });
    }
    if (row.interviewReady) {
      actions.push({
        label: '发起绩效面谈',
        type: 'primary',
        link: true,
        auth: ['hrm:performance:plan:update'],
        onClick: () => handleAction(row, 'interview'),
      });
    }
    if (row.archiveReady) {
      actions.push({
        label: '归档',
        type: 'primary',
        link: true,
        auth: ['hrm:performance:plan:update'],
        onClick: () => handleAction(row, 'archive'),
      });
    }
    actions.push(
      {
        label: '终止考核',
        type: 'danger',
        link: true,
        auth: ['hrm:performance:plan:update'],
        onClick: () => handleAction(row, 'terminate'),
      },
      {
        label: '考核结果',
        type: 'primary',
        link: true,
        onClick: () => openDetail(row.id!, 'employees'),
      },
    );
  }
  if (row.status === HrmPerformancePlanStatus.TERMINATED) {
    actions.push({
      label: '考核记录',
      type: 'primary',
      link: true,
      onClick: () => openDetail(row.id!, 'employees'),
    });
  }
  if (row.status === HrmPerformancePlanStatus.ARCHIVED) {
    actions.push({
      label: '删除',
      type: 'danger',
      link: true,
      auth: ['hrm:performance:plan:delete'],
      popConfirm: {
        title: `确认删除"${row.name}"？`,
        confirm: () => handleDelete(row),
      },
    });
  }
  return actions;
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
    submitOnChange: false,
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          await loadStatusCount(formValues);
          return getPerformancePlanPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            status: activeStatus.value,
            ...formValues,
          });
        },
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true, search: true },
  } as VxeTableGridOptions<HrmPerformancePlanRespVO>,
});

/** 切换计划状态 */
function handleStatusChange(key: number | string) {
  activeStatus.value = Number(key);
  gridApi.query();
}

/** 初始化 */
onMounted(loadStatusCount);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【绩效】绩效模板、绩效计划"
        url="https://doc.iocoder.cn/hrm/performance/template-plan/"
      />
    </template>
    <Grid class="performance-plan-grid">
      <template #toolbar-actions>
        <div class="performance-plan-status-tabs">
          <ElTabs
            v-model="activeStatus"
            class="w-full"
            @tab-change="handleStatusChange"
          >
            <ElTabPane
              v-for="tab in useStatusTabs(statusCount)"
              :key="tab.value"
              :label="`${tab.label}（${tab.count}）`"
              :name="tab.value"
            />
          </ElTabs>
        </div>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['考核计划']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:performance:plan:create'],
              onClick: () => handleForm('create'),
            },
          ]"
        />
      </template>
      <template #planName="{ row }">
        <a class="text-primary cursor-pointer" @click="openDetail(row.id!)">
          {{ row.name }}
        </a>
      </template>
      <template #stageCount="{ row }">
        <div v-if="getStageCountList(row).length" class="flex flex-wrap gap-1">
          <ElTag v-for="item in getStageCountList(row)" :key="item.stageType">
            {{ formatStageCountLabel(item.stageType, item.count) }}
          </ElTag>
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction :actions="buildActions(row)" />
      </template>
    </Grid>
  </Page>
</template>

<style scoped>
.performance-plan-grid :deep(.vxe-toolbar) {
  flex-wrap: wrap;
  row-gap: 0;
  align-items: center;
}

.performance-plan-grid :deep(.vxe-buttons--wrapper) {
  flex: 1 0 100%;
  width: 100%;
  min-width: 100%;
  max-width: 100%;
  overflow: hidden;
}

.performance-plan-grid :deep(.vxe-tools--wrapper),
.performance-plan-grid :deep(.vxe-tools--operate) {
  flex: 1 1 auto;
  flex-wrap: nowrap;
  justify-content: flex-end;
  margin-left: auto;
}

.performance-plan-status-tabs {
  width: 100%;
  min-width: 0;
  overflow: hidden;
}

.performance-plan-status-tabs :deep(.el-tabs__header) {
  margin-bottom: 0;
}

.performance-plan-status-tabs :deep(.el-tabs__nav-wrap::after) {
  display: none;
}
</style>
