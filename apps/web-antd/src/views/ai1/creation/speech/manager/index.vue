<!-- 语音生成管理列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiSpeechRespVO } from '#/api/ai1/creation/speech';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { AiSpeechStatusEnum, AiSpeechStatusLabels } from '@vben/constants';

import { message, Tag } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteSpeech, getSpeechPage } from '#/api/ai1/creation/speech';
import { $t } from '#/locales';
import { isSpeechRunning } from '#/views/ai1/utils';

import { useGridColumns, useGridFormSchema } from './data';
import Detail from './modules/detail.vue';

defineOptions({ name: 'AiSpeechManager' });

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: Detail,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 状态的标签颜色 */
function getStatusTagColor(status: number) {
  if (status === AiSpeechStatusEnum.SUCCESS) {
    return 'success';
  }
  return status === AiSpeechStatusEnum.FAIL ? 'error' : 'processing';
}

/** 查看详情 */
function handleDetail(row: AiSpeechRespVO) {
  detailModalApi.setData({ id: row.id }).open();
}

/** 删除语音 */
async function handleDelete(row: AiSpeechRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.id]),
    duration: 0,
  });
  try {
    await deleteSpeech(row.id);
    message.success($t('ui.actionMessage.deleteSuccess', [row.id]));
    handleRefresh();
  } finally {
    hideLoading();
  }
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
          return await getSpeechPage({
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
  } as VxeTableGridOptions<AiSpeechRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 语音生成" url="https://doc.iocoder.cn/ai/speech/" />
    </template>
    <DetailModal />
    <Grid table-title="语音生成管理列表">
      <template #status="{ row }">
        <Tag :color="getStatusTagColor(row.status)">
          {{ AiSpeechStatusLabels[row.status] || '-' }}
        </Tag>
      </template>
      <template #errorMessage="{ row }">
        <span
          v-if="row.status === AiSpeechStatusEnum.FAIL"
          class="text-red-500"
        >
          {{ row.errorMessage || '-' }}
        </span>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'link',
              icon: ACTION_ICON.VIEW,
              auth: ['ai1:speech:query'],
              onClick: handleDetail.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai1:speech:delete'],
              disabled: isSpeechRunning(row),
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.id]),
                disabled: isSpeechRunning(row),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
