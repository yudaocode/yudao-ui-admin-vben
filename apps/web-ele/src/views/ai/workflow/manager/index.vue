<!-- 工作流管理：控制台查看租户内全部工作流、版本与运行记录，可以把已公开的工作流下架 -->
<script lang="ts" setup>
import type { WorkflowRunRecordData } from '../run/types';
import type { WorkflowVersionListData } from '../version/types';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowRespVO } from '#/api/ai/workflow';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage, ElTag } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getWorkflowPage, updateWorkflowPublicStatus } from '#/api/ai/workflow';

import { useGridColumns, useGridFormSchema } from '../data';
import WorkflowRunRecordList from '../run/workflow-run-record-list.vue';
import WorkflowVersionList from '../version/workflow-version-list.vue';

defineOptions({ name: 'AiWorkflowManager' });

const [RecordModal, recordModalApi] = useVbenModal({
  connectedComponent: WorkflowRunRecordList,
  destroyOnClose: true,
});
const [VersionModal, versionModalApi] = useVbenModal({
  connectedComponent: WorkflowVersionList,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 运行记录：不传工作流时查看租户内全部运行 */
function handleRecords(row?: AiWorkflowRespVO) {
  recordModalApi
    .setData({
      workflowId: row?.id,
      workflowName: row?.name,
    } satisfies WorkflowRunRecordData)
    .open();
}

/** 查看版本：控制台只读，不能恢复为草稿 */
function handleVersion(row: AiWorkflowRespVO) {
  versionModalApi
    .setData({
      workflowId: row.id,
      workflowName: row.name,
      onlineVersion: row.version,
      restorable: false,
    } satisfies WorkflowVersionListData)
    .open();
}

/** 下架：取消公开，所有者可以重新公开 */
async function handleUnpublic(row: AiWorkflowRespVO) {
  try {
    await confirm(
      `确认把工作流【${row.name}】从广场下架吗？下架后其他用户不能再运行、复制，所有者可以重新公开。`,
    );
  } catch {
    return;
  }
  await updateWorkflowPublicStatus(row.id, false);
  ElMessage.success('已下架');
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(true),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getWorkflowPage({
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
  } as VxeTableGridOptions<AiWorkflowRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
    </template>
    <RecordModal />
    <VersionModal />
    <Grid table-title="工作流管理">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '全部运行记录',
              icon: 'lucide:list',
              onClick: () => handleRecords(),
            },
          ]"
        />
      </template>
      <template #version="{ row }">
        <ElTag v-if="row.version" type="success">
          已发布 v{{ row.version }}
        </ElTag>
        <ElTag type="info" v-else>未发布</ElTag>
      </template>
      <template #publicStatus="{ row }">
        <ElTag v-if="row.publicStatus" type="primary">已公开</ElTag>
        <ElTag type="info" v-else>未公开</ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '版本',
              type: 'primary',
              link: true,
              onClick: handleVersion.bind(null, row),
            },
            {
              label: '运行记录',
              type: 'primary',
              link: true,
              onClick: handleRecords.bind(null, row),
            },
            {
              label: '下架',
              type: 'danger',
              link: true,
              auth: ['ai1:workflow:update', 'ai1:workflow:manage'],
              disabled: !row.publicStatus,
              onClick: handleUnpublic.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
