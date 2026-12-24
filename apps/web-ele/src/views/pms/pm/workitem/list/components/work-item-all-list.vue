<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PmsWorkItemRespVO } from '#/api/pms/pm/workitem';

import { reactive } from 'vue';
import { useRoute } from 'vue-router';

import { useVbenDrawer, useVbenModal } from '@vben/common-ui';
import { PmsWorkItemLifecycleStatus, PmsWorkItemType } from '@vben/constants';
import { download, parseId } from '@vben/utils';

import {
  ElButton,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElProgress,
} from 'element-plus';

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
  formOptions: {
    schema: useWorkItemSearchFormSchema({
      projectId: props.projectId,
      projectType: props.projectType,
      iterationId: props.iterationId,
      showTypes: true,
      showUnplanned: true,
      assigneeUserIds: queryParams.assigneeUserIds,
    }),
    submitOnEnter: true,
    wrapperClass: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    pagerConfig: {
      pageSize: queryParams.pageSize,
    },
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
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
            ...formValues,
          });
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
    <!-- 搜索与操作 -->
    <div class="flex shrink-0 flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <ElDropdown
          v-if="editable"
          v-access:code="['pms:pm:work-item:create']"
          @command="handleCreate"
        >
          <ElButton type="primary">新建</ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem :command="PmsWorkItemType.REQUIREMENT">
                新建需求
              </ElDropdownItem>
              <ElDropdownItem :command="PmsWorkItemType.TASK">
                新建任务
              </ElDropdownItem>
              <ElDropdownItem :command="PmsWorkItemType.DEFECT">
                新建缺陷
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <ElButton
          v-access:code="['pms:pm:work-item:export']"
          @click="handleExport"
        >
          导出
        </ElButton>
      </div>
    </div>

    <!-- 列表 -->
    <Grid class="mt-4 min-h-[520px] flex-1">
      <template #serialNumber="{ row }"> #{{ row.serialNumber }} </template>
      <template #name="{ row }">
        <ElButton link type="primary" @click="handleDetail(row)">
          {{ row.name }}
        </ElButton>
      </template>
      <template #progress="{ row }">
        <ElProgress :percentage="row.progress" />
      </template>
    </Grid>

    <!-- 工作项新增表单 -->
    <WorkItemFormModal @success="handleDataChanged" />
    <!-- 工作项详情 -->
    <WorkItemDetailDrawer @success="handleDataChanged" />
  </div>
</template>
