<!-- 支付应用列表页 -->
<script lang="ts" setup>
import type { ActionItem, VxeTableGridOptions } from '#/adapter/vxe-table';
import type { PayAppPageItemRespVO } from '#/api/pay/app';

import { useAccess } from '@vben/access';
import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CommonStatusEnum, PayChannelEnum } from '@vben/constants';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { deleteApp, getAppPage, updateAppStatus } from '#/api/pay/app';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import AppForm from './modules/app-form.vue';
import ChannelForm from './modules/channel-form.vue';

const { hasAccessByCodes } = useAccess();

const [AppFormModal, appFormModalApi] = useVbenModal({
  connectedComponent: AppForm,
  destroyOnClose: true,
});
const [ChannelFormModal, channelFormModalApi] = useVbenModal({
  connectedComponent: ChannelForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑支付应用 */
function handleForm(id?: number) {
  appFormModalApi.setData({ id }).open();
}

/** 删除支付应用 */
async function handleDelete(row: PayAppPageItemRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteApp(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 更新支付应用状态 */
async function handleStatusChange(
  newStatus: number,
  row: PayAppPageItemRespVO,
): Promise<boolean | undefined> {
  const text = newStatus === CommonStatusEnum.ENABLE ? '启用' : '停用';
  try {
    await confirm(`确认要${text + row.name}应用吗?`);
  } catch {
    return false;
  }
  await updateAppStatus({
    id: row.id,
    status: newStatus,
  });
  ElMessage.success(`${text}成功`);
  return true;
}

/** 新增或编辑支付渠道 */
function handleChannelForm(row: PayAppPageItemRespVO, channelCode: string) {
  channelFormModalApi.setData({ appId: row.id, code: channelCode }).open();
}

/** 生成渠道配置按钮：按钮兼作配置状态，无渠道权限时禁用 */
function createChannelConfigAction(
  row: PayAppPageItemRespVO,
  channelCode: string,
): ActionItem[] {
  const exists = row.channelCodes?.includes(channelCode);
  return [
    {
      type: exists ? 'primary' : 'danger',
      size: 'small',
      icon: exists ? 'lucide:check' : 'lucide:x',
      disabled:
        !hasAccessByCodes(['pay:channel:query']) ||
        !hasAccessByCodes([
          exists ? 'pay:channel:update' : 'pay:channel:create',
        ]),
      onClick: handleChannelForm.bind(null, row, channelCode),
    },
  ];
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(handleStatusChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getAppPage({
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
  } as VxeTableGridOptions<PayAppPageItemRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="支付功能开启" url="https://doc.iocoder.cn/pay/build/" />
    </template>

    <AppFormModal @success="handleRefresh" />
    <ChannelFormModal @success="handleRefresh" />

    <Grid table-title="应用列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['应用']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['pay:app:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['pay:app:update'],
              onClick: handleForm.bind(null, row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['pay:app:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
      <template #alipayAppConfig="{ row }">
        <TableAction
          :actions="
            createChannelConfigAction(row, PayChannelEnum.ALIPAY_APP.code)
          "
        />
      </template>
      <template #alipayPCConfig="{ row }">
        <TableAction
          :actions="
            createChannelConfigAction(row, PayChannelEnum.ALIPAY_PC.code)
          "
        />
      </template>
      <template #alipayWAPConfig="{ row }">
        <TableAction
          :actions="
            createChannelConfigAction(row, PayChannelEnum.ALIPAY_WAP.code)
          "
        />
      </template>
      <template #alipayQrConfig="{ row }">
        <TableAction
          :actions="
            createChannelConfigAction(row, PayChannelEnum.ALIPAY_QR.code)
          "
        />
      </template>
      <template #alipayBarConfig="{ row }">
        <TableAction
          :actions="
            createChannelConfigAction(row, PayChannelEnum.ALIPAY_BAR.code)
          "
        />
      </template>
      <template #wxLiteConfig="{ row }">
        <TableAction
          :actions="createChannelConfigAction(row, PayChannelEnum.WX_LITE.code)"
        />
      </template>
      <template #wxPubConfig="{ row }">
        <TableAction
          :actions="createChannelConfigAction(row, PayChannelEnum.WX_PUB.code)"
        />
      </template>
      <template #wxAppConfig="{ row }">
        <TableAction
          :actions="createChannelConfigAction(row, PayChannelEnum.WX_APP.code)"
        />
      </template>
      <template #wxNativeConfig="{ row }">
        <TableAction
          :actions="
            createChannelConfigAction(row, PayChannelEnum.WX_NATIVE.code)
          "
        />
      </template>
      <template #wxWapConfig="{ row }">
        <TableAction
          :actions="createChannelConfigAction(row, PayChannelEnum.WX_WAP.code)"
        />
      </template>
      <template #wxBarConfig="{ row }">
        <TableAction
          :actions="createChannelConfigAction(row, PayChannelEnum.WX_BAR.code)"
        />
      </template>
      <template #walletConfig="{ row }">
        <TableAction
          :actions="createChannelConfigAction(row, PayChannelEnum.WALLET.code)"
        />
      </template>
      <template #mockConfig="{ row }">
        <TableAction
          :actions="createChannelConfigAction(row, PayChannelEnum.MOCK.code)"
        />
      </template>
    </Grid>
  </Page>
</template>
