<!-- 待办任务列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { BpmTaskRespVO } from '#/api/bpm/task';

import { onActivated, ref } from 'vue';

import { DocAlert, Page } from '@vben/common-ui';

import { ElCard, ElTabPane, ElTabs } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getTaskRevisionPage, getTaskTodoPage } from '#/api/bpm/task';
import { router } from '#/router';

import {
  useGridColumns,
  useGridFormSchema,
  useRevisionGridColumns,
} from './data';

defineOptions({ name: 'BpmTodoTask' });

/** 当前 Tab：approval 待我审批、revision 待我修改 */
const activeTab = ref('approval');

/** 办理任务 */
function handleAudit(row: BpmTaskRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: row.processInstance!.id,
      taskId: row.id,
    },
  });
}

/** 修改任务（退回修改后，重新提交） */
function handleRevision(row: BpmTaskRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: row.processInstanceId,
      taskId: row.id,
    },
  });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getTaskTodoPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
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
  } as VxeTableGridOptions<BpmTaskRespVO>,
});

const [RevisionGrid, revisionGridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useRevisionGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          return await getTaskRevisionPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
          });
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
    },
  } as VxeTableGridOptions<BpmTaskRespVO>,
});

/** 切换 Tab：待我修改列表切换时重新挂载并加载，待我审批列表需要刷新 */
function handleTabChange() {
  if (activeTab.value === 'approval') {
    gridApi.query();
  }
}

/** 激活时（如从详情页重新提交后返回），刷新当前 Tab 的列表 */
onActivated(() => {
  if (activeTab.value === 'revision') {
    revisionGridApi.query();
  } else {
    gridApi.query();
  }
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="审批通过、不通过、驳回"
        url="https://doc.iocoder.cn/bpm/task-todo-done/"
      />
      <DocAlert title="审批加签、减签" url="https://doc.iocoder.cn/bpm/sign/" />
      <DocAlert
        title="审批转办、委派、抄送"
        url="https://doc.iocoder.cn/bpm/task-delegation-and-cc/"
      />
      <DocAlert title="审批加签、减签" url="https://doc.iocoder.cn/bpm/sign/" />
    </template>

    <div class="flex h-full flex-col">
      <ElCard class="mb-2" shadow="never" :body-style="{ padding: '0 16px' }">
        <ElTabs v-model="activeTab" @tab-change="handleTabChange">
          <ElTabPane label="待我审批" name="approval" />
          <ElTabPane label="待我修改" name="revision" />
        </ElTabs>
      </ElCard>
      <div class="min-h-0 flex-1">
        <Grid v-show="activeTab === 'approval'" table-title="待办任务">
          <template #actions="{ row }">
            <TableAction
              :actions="[
                {
                  label: '办理',
                  type: 'primary',
                  link: true,
                  icon: ACTION_ICON.VIEW,
                  auth: ['bpm:task:query'],
                  onClick: handleAudit.bind(null, row),
                },
              ]"
            />
          </template>
        </Grid>
        <RevisionGrid v-if="activeTab === 'revision'" table-title="待我修改">
          <template #actions="{ row }">
            <TableAction
              :actions="[
                {
                  label: '修改',
                  type: 'primary',
                  link: true,
                  icon: ACTION_ICON.EDIT,
                  auth: ['bpm:task:query'],
                  onClick: handleRevision.bind(null, row),
                },
              ]"
            />
          </template>
        </RevisionGrid>
      </div>
    </div>
  </Page>
</template>

<style lang="scss" scoped>
:deep(.el-tabs__header) {
  margin-bottom: 0;
}
</style>
