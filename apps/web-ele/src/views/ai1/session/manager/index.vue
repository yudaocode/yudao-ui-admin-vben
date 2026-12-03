<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSessionApi } from '#/api/ai1/session';

import { useRoute } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { parseId } from '@vben/utils';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSessionPage } from '#/api/ai1/session';

import { useGridColumns, useGridFormSchema } from './data';
import Detail from './modules/detail.vue';

/** AI 会话管理 */
defineOptions({ name: 'AiSessionManager' });

const route = useRoute(); // 路由

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: Detail,
  destroyOnClose: true,
});

/** 查看会话明细 */
function handleDetail(row: AiSessionApi.Session) {
  detailModalApi.setData(row).open();
}

const [Grid] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(parseId(route.query.agentId) || undefined),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getSessionPage({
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
  } as VxeTableGridOptions<AiSessionApi.Session>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Agent 对话" url="https://doc.iocoder.cn/ai/session/" />
    </template>
    <DetailModal />
    <Grid table-title="会话列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '查看',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['ai1:session:query'],
              onClick: handleDetail.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
