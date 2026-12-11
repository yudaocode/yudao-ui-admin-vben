<!-- Agent 管理列表页：只负责查询和公开、不公开，新增、编辑、删除在「我的 Agent」 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiAgentRespVO } from '#/api/ai1/agent';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import { ElAvatar, ElMessage, ElTag } from 'element-plus';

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
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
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
        <ElAvatar :size="28" :src="row.avatar || undefined">
          <IconifyIcon icon="lucide:cpu" />
        </ElAvatar>
      </template>
      <template #abilities="{ row }">
        <template v-if="getAgentAbilities(row).length > 0">
          <ElTag
            v-for="ability in getAgentAbilities(row)"
            :key="ability"
            size="small"
            class="mr-1"
          >
            {{ ability }}
          </ElTag>
        </template>
        <span v-else>-</span>
      </template>
      <template #creator="{ row }">
        <ElTag :type="row.userId ? 'warning' : 'primary'">
          {{ row.userId ? '用户' : '管理后台' }}
        </ElTag>
      </template>
      <template #publicStatus="{ row }">
        <ElTag :type="row.publicStatus ? 'success' : 'info'">
          {{ row.publicStatus ? '已公开' : '未公开' }}
        </ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: row.publicStatus ? 'warning' : 'success',
              link: true,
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
