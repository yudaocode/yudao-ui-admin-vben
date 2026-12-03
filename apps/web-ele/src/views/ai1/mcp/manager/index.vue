<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiMcpApi } from '#/api/ai1/mcp';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage, ElTag, ElTooltip } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getMcp, getMcpPage, updateMcpPublicStatus } from '#/api/ai1/mcp';
import { $t } from '#/locales';

import Preview from '../components/preview.vue';
import { useGridColumns, useGridFormSchema } from '../data';

/** 控制台 MCP 管理：只保留查询与公开/不公开；新建、编辑、测试、授权由用户在【MCP 配置】完成 */
defineOptions({ name: 'AiMcp' });

const [PreviewModal, previewModalApi] = useVbenModal({
  connectedComponent: Preview,
  destroyOnClose: true,
});

/** 预览：只读查看摘要与工具，不测试连接 */
function handlePreview(row: AiMcpApi.Mcp) {
  previewModalApi.setData({ id: row.id }).open();
}

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiMcpApi.Mcp) {
  const publicStatus = !row.publicStatus;
  try {
    await confirm(
      `确认要将MCP【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    );
  } catch {
    return;
  }
  await updateMcpPublicStatus(row.id!, publicStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.query();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(true),
  },
  gridOptions: {
    columns: useGridColumns(true),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getMcpPage({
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
  } as VxeTableGridOptions<AiMcpApi.Mcp>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="MCP 工具" url="https://doc.iocoder.cn/ai/mcp-client/" />
    </template>
    <!-- 只读预览弹窗：仅摘要与工具，不含请求头、配置，也不触发连接测试 -->
    <PreviewModal :get-mcp="getMcp" />
    <Grid table-title="MCP 列表">
      <template #publicStatus="{ row }">
        <ElTag :type="row.publicStatus ? 'success' : 'info'">
          {{ row.publicStatus ? '已公开' : '未公开' }}
        </ElTag>
      </template>
      <template #agentNames="{ row }">
        <template v-if="row.agentNames?.length">
          <ElTag
            v-for="name in row.agentNames.slice(0, 2)"
            :key="name"
            class="mr-1"
          >
            {{ name }}
          </ElTag>
          <ElTooltip
            v-if="row.agentNames.length > 2"
            :content="row.agentNames.join('、')"
          >
            <ElTag>+{{ row.agentNames.length - 2 }}</ElTag>
          </ElTooltip>
        </template>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '预览',
              type: 'primary',
              link: true,
              icon: 'lucide:eye',
              auth: ['ai1:mcp:query'],
              onClick: handlePreview.bind(null, row),
            },
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'primary',
              link: true,
              icon: row.publicStatus ? 'lucide:lock' : 'lucide:globe',
              auth: ['ai1:mcp:public'],
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
