<!-- 工具管理列表页：只负责查询和公开、不公开，新增、编辑、试运行在「工具配置」 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiToolRespVO } from '#/api/ai/tool';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { message, Tag, Tooltip } from 'ant-design-vue';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getTool, getToolPage, updateToolPublicStatus } from '#/api/ai/tool';
import { $t } from '#/locales';

import { ToolPreview } from '../components';
import { useGridColumns, useGridFormSchema } from '../data';

defineOptions({ name: 'AiToolManager' });

const [PreviewModal, previewModalApi] = useVbenModal({
  connectedComponent: ToolPreview,
  destroyOnClose: true,
});

/** 预览：只读查看，含脚本代码，便于公开前审核 */
function handlePreview(row: AiToolRespVO) {
  previewModalApi.setData({ id: row.id }).open();
}

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiToolRespVO) {
  const publicStatus = !row.publicStatus;
  try {
    await confirm(
      `确认要将工具【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    );
  } catch {
    return;
  }
  await updateToolPublicStatus(row.id!, publicStatus);
  message.success($t('ui.actionMessage.operationSuccess'));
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
        query: async ({ page }, formValues) =>
          getToolPage({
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
    <!-- 只读预览弹窗：含脚本代码，不触发试运行 -->
    <PreviewModal :get-tool="getTool" />
    <Grid table-title="工具列表">
      <template #needConfirm="{ row }">
        <Tag :color="row.needConfirm ? 'warning' : 'default'">
          {{ row.needConfirm ? '需确认' : '直接调用' }}
        </Tag>
      </template>
      <template #publicStatus="{ row }">
        <Tag :color="row.publicStatus ? 'success' : 'default'">
          {{ row.publicStatus ? '已公开' : '未公开' }}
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
              label: '预览',
              type: 'link',
              icon: 'lucide:eye',
              auth: ['ai1:tool:query'],
              onClick: handlePreview.bind(null, row),
            },
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'link',
              icon: row.publicStatus ? 'lucide:lock' : 'lucide:globe',
              auth: ['ai1:tool:public'],
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
