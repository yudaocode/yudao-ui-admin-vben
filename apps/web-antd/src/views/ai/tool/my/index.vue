<!-- 我的工具列表页：新增、编辑（弹窗内试运行），公开工具在「工具市场」浏览 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiToolRespVO } from '#/api/ai/tool';

import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { message, Tag, Tooltip } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteToolMy, getToolMyPage } from '#/api/ai/tool';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from '../data';
import Form from './modules/form.vue';

defineOptions({ name: 'AiToolMy' });

const router = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑工具 */
function handleForm(row?: AiToolRespVO) {
  formModalApi.setData(row ? { id: row.id } : null).open();
}

/** 删除工具 */
async function handleDelete(row: AiToolRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    // 发起删除
    await deleteToolMy(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 打开工具市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function handleMarket() {
  router.push({ name: 'AiToolMarket' });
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
        query: async ({ page }, formValues) =>
          getToolMyPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          }),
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
  } as VxeTableGridOptions<AiToolRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="Agent 自定义工具"
        url="https://doc.iocoder.cn/ai/tool/"
      />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid table-title="工具列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['工具']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai1:tool:create'],
              onClick: () => handleForm(),
            },
            {
              label: '工具市场',
              type: 'default',
              icon: 'lucide:store',
              onClick: handleMarket,
            },
          ]"
        />
      </template>
      <template #needConfirm="{ row }">
        <Tag :color="row.needConfirm ? 'warning' : 'default'">
          {{ row.needConfirm ? '需确认' : '直接调用' }}
        </Tag>
      </template>
      <template #agentNames="{ row }">
        <template v-if="row.agentNames?.length">
          <Tag v-for="name in row.agentNames.slice(0, 2)" :key="name">
            {{ name }}
          </Tag>
          <Tooltip
            v-if="row.agentNames.length > 2"
            :title="row.agentNames.join('、')"
          >
            <Tag>+{{ row.agentNames.length - 2 }}</Tag>
          </Tooltip>
        </template>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['ai1:tool:update'],
              onClick: handleForm.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:tool:delete'],
              popConfirm: {
                title: `是否确认删除工具【${row.name}】？`,
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
