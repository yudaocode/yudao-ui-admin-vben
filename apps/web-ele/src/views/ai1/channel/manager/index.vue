<!-- 渠道管理（控制台）：查看所有用户的消息渠道，只能启用、停用；凭证由所有者在「消息渠道」维护 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiChannelRespVO } from '#/api/ai1/channel';

import { confirm, Page } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getChannelPage, updateChannelStatus } from '#/api/ai1/channel';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from '../data';

defineOptions({ name: 'AiChannelManager' });

/** 启用、停用消息渠道 */
async function handleStatusChange(
  newStatus: number,
  row: AiChannelRespVO,
): Promise<boolean | undefined> {
  const enable = newStatus === CommonStatusEnum.ENABLE;
  try {
    await confirm(
      enable
        ? `确认要启用渠道【${row.name}】吗？`
        : `确认要停用渠道【${row.name}】吗？停用后工作流、定时任务不再往它推送，重新启用即恢复。`,
    );
  } catch {
    return false;
  }
  await updateChannelStatus(row.id, newStatus);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  return true;
}

const [Grid] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(true),
  },
  gridOptions: {
    columns: useGridColumns(true, handleStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getChannelPage({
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
  } as VxeTableGridOptions<AiChannelRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <Grid table-title="消息渠道列表" />
  </Page>
</template>
