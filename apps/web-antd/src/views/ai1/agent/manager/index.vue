<!-- Agent 管理列表页：只负责查询和公开、不公开，新增、编辑、删除在「我的 Agent」 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiAgentRespVO } from '#/api/ai1/agent';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { Avatar, message, Tag } from 'ant-design-vue';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAgentPage, updateAgentPublicStatus } from '#/api/ai1/agent';
import { $t } from '#/locales';

import { getAgentAbilities, useGridColumns, useGridFormSchema } from './data';

defineOptions({ name: 'AiAgent' });

/** 更新 Agent 公开状态 */
async function handlePublicStatus(row: AiAgentRespVO) {
  const publicStatus = !row.publicStatus;
  try {
    await confirm(
      `确认要将 Agent「${row.name}」设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    );
  } catch {
    return;
  }
  await updateAgentPublicStatus(row.id!, publicStatus);
  message.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.query();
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
          return await getAgentPage({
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
  } as VxeTableGridOptions<AiAgentRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
      <DocAlert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
    </template>
    <Grid table-title="Agent 列表">
      <template #avatar="{ row }">
        <Avatar :size="28" :src="row.avatar || undefined">
          <template #icon>
            <IconifyIcon
              icon="lucide:cpu"
              class="inline-block align-[-0.125em]"
            />
          </template>
        </Avatar>
      </template>
      <template #abilities="{ row }">
        <template v-if="getAgentAbilities(row).length > 0">
          <Tag v-for="ability in getAgentAbilities(row)" :key="ability">
            {{ ability }}
          </Tag>
        </template>
        <span v-else>-</span>
      </template>
      <template #creator="{ row }">
        <Tag :color="row.userId ? 'warning' : 'processing'">
          {{ row.userId ? '用户' : '管理后台' }}
        </Tag>
      </template>
      <template #publicStatus="{ row }">
        <Tag :color="row.publicStatus ? 'success' : 'default'">
          {{ row.publicStatus ? '已公开' : '未公开' }}
        </Tag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'link',
              icon: row.publicStatus ? 'lucide:eye-off' : 'lucide:eye',
              auth: ['ai1:agent:update'],
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
