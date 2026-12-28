<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsWorkItemRespVO } from '#/api/pms/pm/workitem';

import { reactive } from 'vue';
import { useRoute } from 'vue-router';

import { useAccess } from '@vben/access';
import { useVbenDrawer, useVbenModal } from '@vben/common-ui';
import { PmsWorkItemLifecycleStatus, PmsWorkItemType } from '@vben/constants';
import { download, parseId } from '@vben/utils';

import { Button, Dropdown, Menu, Progress } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { exportWorkItemList, getWorkItemPage } from '#/api/pms/pm/workitem';

import { WorkItemDetail } from '../../detail/components';
import { useGridColumns, useWorkItemSearchFormSchema } from '../data';
import WorkItemForm from './work-item-form.vue';

defineOptions({ name: 'PmsWorkItemAllList' });

const props = defineProps<{
  editable: boolean;
  iterationId?: number;
  projectId: number;
  projectType: number;
}>();

const emit = defineEmits<{ changed: [] }>();

const { hasAccessByCodes } = useAccess();
const route = useRoute();

const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  projectId: props.projectId,
  types: [] as number[],
  name: undefined as string | undefined,
  statuses: [] as number[],
  priorities: [] as number[],
  iterationId: props.iterationId,
  iterationIds: [] as number[],
  excludedIterationIds: [] as number[],
  assigneeUserIds: route.query.assigneeUserId
    ? [parseId(route.query.assigneeUserId) as number]
    : ([] as number[]),
  labelIds: [] as number[],
  unplannedOnly: false,
  rootOnly: true,
  lifecycleStatus: PmsWorkItemLifecycleStatus.ACTIVE,
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    pagerConfig: {
      pageSize: queryParams.pageSize,
    },
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          queryParams.pageNo = page.currentPage;
          queryParams.pageSize = page.pageSize;
          return await getWorkItemPage(queryParams);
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
  } as VxeTableGridOptions<PmsWorkItemRespVO>,
});

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1;
  await gridApi.reload();
}

/** 提交筛选 */
async function handleFilterSubmit(values: any) {
  Object.assign(queryParams, {
    name: undefined,
    types: [],
    statuses: [],
    priorities: [],
    iterationIds: [],
    excludedIterationIds: [],
    assigneeUserIds: [],
    labelIds: [],
    unplannedOnly: false,
    ...values,
  });
  await handleQuery();
}

const [FilterForm, filterFormApi] = useVbenForm({
  commonConfig: {
    componentProps: { class: 'w-full' },
    labelWidth: 80,
  },
  compact: true,
  layout: 'horizontal',
  schema: useWorkItemSearchFormSchema({
    projectId: props.projectId,
    projectType: props.projectType,
    iterationId: props.iterationId,
    showTypes: true,
    showUnplanned: true,
    assigneeUserIds: queryParams.assigneeUserIds,
  }),
  showCollapseButton: true,
  submitButtonOptions: { content: '搜索' },
  submitOnEnter: true,
  wrapperClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
  handleSubmit: handleFilterSubmit,
  handleReset: async () => {
    // 传入 handleReset 后框架不再重置表单，需主动重置
    await filterFormApi.reset();
    await handleFilterSubmit(await filterFormApi.getValues());
  },
});

const [WorkItemFormModal, workItemFormModalApi] = useVbenModal({
  destroyOnClose: true,
  connectedComponent: WorkItemForm,
});
const [WorkItemDetailDrawer, workItemDetailDrawerApi] = useVbenDrawer({
  connectedComponent: WorkItemDetail,
});

/** 新增工作项 */
function handleCreate(type: number) {
  workItemFormModalApi
    .setData({
      createContext: {
        projectId: props.projectId,
        projectType: props.projectType,
        type,
        iterationId: props.iterationId,
      },
    })
    .open();
}

/** 查看工作项详情 */
function handleDetail(workItem: PmsWorkItemRespVO) {
  workItemDetailDrawerApi.setData({ id: workItem.id! }).open();
}

/** 刷新工作项并通知上层统计同步 */
async function handleDataChanged() {
  await gridApi.reload();
  emit('changed');
}

/** 导出全部事项 */
async function handleExport() {
  const data = await exportWorkItemList(queryParams);
  download.excel(data, '全部事项.xlsx');
}

defineExpose({ refresh: () => gridApi.reload() });
</script>

<template>
  <div class="flex h-full flex-col">
    <!-- 工作项筛选 -->
    <FilterForm class="mb-4 shrink-0" />

    <!-- 创建与导出 -->
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div class="ml-auto flex items-center gap-3">
        <Dropdown
          v-if="editable && hasAccessByCodes(['pms:pm:work-item:create'])"
          :trigger="['click']"
        >
          <Button type="primary">新建</Button>
          <template #popupRender>
            <Menu @click="({ key }: any) => handleCreate(Number(key))">
              <Menu.Item :key="PmsWorkItemType.REQUIREMENT">新建需求</Menu.Item>
              <Menu.Item :key="PmsWorkItemType.TASK">新建任务</Menu.Item>
              <Menu.Item :key="PmsWorkItemType.DEFECT">新建缺陷</Menu.Item>
            </Menu>
          </template>
        </Dropdown>
        <Button
          v-access:code="['pms:pm:work-item:export']"
          @click="handleExport"
        >
          导出
        </Button>
      </div>
    </div>

    <!-- 列表 -->
    <Grid class="min-h-[320px] flex-1">
      <template #serialNumber="{ row }"> #{{ row.serialNumber }} </template>
      <template #name="{ row }">
        <Button type="link" @click="handleDetail(row)">
          {{ row.name }}
        </Button>
      </template>
      <template #progress="{ row }">
        <Progress :percent="row.progress" />
      </template>
    </Grid>

    <!-- 工作项新增表单 -->
    <WorkItemFormModal @success="handleDataChanged" />
    <!-- 工作项详情 -->
    <WorkItemDetailDrawer @success="handleDataChanged" />
  </div>
</template>
