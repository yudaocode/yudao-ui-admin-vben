<!-- 工具管理列表页：只负责查询和公开、不公开，新增、编辑、试运行在「工具配置」 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiToolRespVO } from '#/api/ai/tool';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage, ElTag, ElTooltip } from 'element-plus';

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
        <ElTag :type="row.needConfirm ? 'warning' : 'info'">
          {{ row.needConfirm ? '需确认' : '直接调用' }}
        </ElTag>
      </template>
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
            type="info"
            class="mr-1"
          >
            {{ name }}
          </ElTag>
          <ElTooltip
            v-if="row.agentNames.length > 2"
            :content="row.agentNames.join('、')"
          >
            <ElTag type="info">+{{ row.agentNames.length - 2 }}</ElTag>
          </ElTooltip>
        </template>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '预览',
              type: 'primary',
              link: true,
              icon: 'lucide:eye',
              auth: ['ai1:tool:query'],
              onClick: handlePreview.bind(null, row),
            },
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: row.publicStatus ? 'warning' : 'success',
              link: true,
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
