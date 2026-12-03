<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiWorkflowApi } from '#/api/ai1/workflow';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getWorkflowPage } from '#/api/ai1/workflow';

import { useGridColumns, useGridFormSchema } from './data';
import RunForm from './modules/run-form.vue';

/** AI 工作流：列出启用的工作流，按保存的定义运行 */
defineOptions({ name: 'AiWorkflow' });

const [RunModal, runModalApi] = useVbenModal({
  connectedComponent: RunForm,
  destroyOnClose: true,
});

/** 运行工作流 */
function handleRun(row: AiWorkflowApi.Workflow) {
  runModalApi.setData(row).open();
}

const [Grid] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    emptyText: '暂无启用的工作流',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getWorkflowPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            status: CommonStatusEnum.ENABLE,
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
  } as VxeTableGridOptions<AiWorkflowApi.Workflow>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
    </template>
    <RunModal />
    <Grid table-title="AI 工作流列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '运行',
              type: 'primary',
              link: true,
              auth: ['ai1:workflow:test'],
              onClick: handleRun.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
