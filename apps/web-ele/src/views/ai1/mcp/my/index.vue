<!-- 我的 MCP 列表页：新增、编辑（弹窗内测试连接与选择工具），公开 MCP 在「MCP 市场」浏览 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiMcpRespVO } from '#/api/ai1/mcp';

import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage, ElTag, ElTooltip } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteMcpMy, getMcpMyPage } from '#/api/ai1/mcp';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from '../data';
import Form from './modules/form.vue';

defineOptions({ name: 'AiMcpConfig' });

const router = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑 MCP */
function handleForm(row?: AiMcpRespVO) {
  formModalApi.setData(row ? { id: row.id } : null).open();
}

/** 删除 MCP */
async function handleDelete(row: AiMcpRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteMcpMy(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 删除确认文案：被 Agent 引用时提示 */
function getDeleteConfirmTitle(row: AiMcpRespVO) {
  const agentTip = row.agentNames?.length
    ? `被 Agent【${row.agentNames.join('、')}】引用，`
    : '';
  return `${agentTip}是否确认删除该 MCP？`;
}

/** 打开 MCP 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function handleMarket() {
  router.push({ name: 'AiMcpMarket' });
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
          return await getMcpMyPage({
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
  } as VxeTableGridOptions<AiMcpRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="MCP 工具" url="https://doc.iocoder.cn/ai/mcp-client/" />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid table-title="MCP 列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['MCP']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai1:mcp:create'],
              onClick: () => handleForm(),
            },
            {
              label: 'MCP 市场',
              type: 'default',
              icon: 'lucide:store',
              onClick: handleMarket,
            },
          ]"
        />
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
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:mcp:update'],
              onClick: handleForm.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:mcp:delete'],
              popConfirm: {
                title: getDeleteConfirmTitle(row),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
