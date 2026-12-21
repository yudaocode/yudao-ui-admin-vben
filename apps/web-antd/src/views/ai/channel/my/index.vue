<!-- 消息渠道：我的飞书、钉钉、企业微信、邮件渠道；只用于推送 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiChannelRespVO } from '#/api/ai/channel';

import { ref } from 'vue';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum } from '@vben/constants';

import { Alert, message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  checkChannelMy,
  deleteChannelMy,
  getChannelMyPage,
  updateChannelStatusMy,
} from '#/api/ai/channel';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from '../data';
import Form from './modules/form.vue';

defineOptions({ name: 'AiChannelMy' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const checkingId = ref<number>(); // 正在检测连接的渠道编号

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑消息渠道 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 启用、停用消息渠道 */
async function handleStatusChange(
  newStatus: number,
  row: AiChannelRespVO,
): Promise<boolean | undefined> {
  const enable = newStatus === CommonStatusEnum.ENABLE;
  try {
    await confirm(`确认要${enable ? '启用' : '停用'}渠道【${row.name}】吗？`);
  } catch {
    return false;
  }
  await updateChannelStatusMy(row.id, newStatus);
  message.success($t('ui.actionMessage.operationSuccess'));
  return true;
}

/** 删除消息渠道 */
async function handleDelete(row: AiChannelRespVO) {
  try {
    await confirm(`是否确认删除渠道【${row.name}】？`);
  } catch {
    return;
  }
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    await deleteChannelMy(row.id);
    message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 检测渠道连接：飞书、钉钉、企业微信会往群里发一条测试消息，邮件只做 SMTP 连接与认证 */
async function handleCheck(row: AiChannelRespVO) {
  checkingId.value = row.id;
  try {
    const result = await checkChannelMy(row.id);
    if (result.success) {
      message.success(`渠道【${row.name}】连接正常`);
    } else {
      message.error(`渠道【${row.name}】连接异常：${result.message}`);
    }
  } finally {
    checkingId.value = undefined;
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(false, handleStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getChannelMyPage({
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
  } as VxeTableGridOptions<AiChannelRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 消息渠道" url="https://doc.iocoder.cn/ai/channel/" />
    </template>
    <FormModal @success="handleRefresh" />
    <Alert
      class="!mb-3"
      :closable="false"
      message="渠道用于工作流「渠道消息」节点与定时任务结果推送：只推送，不接收入站消息。"
      show-icon
      type="info"
    />
    <Grid table-title="消息渠道列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['消息渠道']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['ai:channel:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '检测连接',
              type: 'link',
              auth: ['ai:channel:update'],
              loading: checkingId === row.id,
              onClick: handleCheck.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['ai:channel:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['ai:channel:delete'],
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
