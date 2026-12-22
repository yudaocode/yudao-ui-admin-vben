<!-- 分销用户列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { BrokerageUserRespVO } from '#/api/mall/trade/brokerage/user';

import { useAccess } from '@vben/access';
import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { $t } from '@vben/locales';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  clearBindUser,
  getBrokerageUserPage,
  updateBrokerageEnabled,
} from '#/api/mall/trade/brokerage/user';

import { useGridColumns, useGridFormSchema } from './data';
import CreateForm from './modules/create-form.vue';
import BrokerageOrderListModal from './modules/order-list-modal.vue';
import UpdateForm from './modules/update-form.vue';
import BrokerageUserListModal from './modules/user-list-modal.vue';

defineOptions({ name: 'TradeBrokerageUser' });

const { hasAccessByCodes } = useAccess();

const [CreateFormModal, createFormModalApi] = useVbenModal({
  connectedComponent: CreateForm,
  destroyOnClose: true,
});

const [UpdateFormModal, updateModalApi] = useVbenModal({
  connectedComponent: UpdateForm,
  destroyOnClose: true,
});

const [OrderListModal, orderListModalApi] = useVbenModal({
  connectedComponent: BrokerageOrderListModal,
  destroyOnClose: true,
});

const [UserListModal, userListModalApi] = useVbenModal({
  connectedComponent: BrokerageUserListModal,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增分销员 */
function handleCreate() {
  createFormModalApi.open();
}

/** 编辑分销员 */
function handleUpdateForm(row: BrokerageUserRespVO) {
  updateModalApi.setData(row).open();
}

/** 打开推广人列表 */
function handleOpenUserList(row: BrokerageUserRespVO) {
  userListModalApi.setData(row).open();
}

/** 打开推广订单列表 */
function handleOpenOrderList(row: BrokerageUserRespVO) {
  orderListModalApi.setData(row).open();
}

/** 清除上级推广人 */
async function handleClearBindUser(row: BrokerageUserRespVO) {
  try {
    await confirm('确定清除该用户的上级推广人吗？');
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.nickname]),
  });
  try {
    await clearBindUser({ id: row.id! });
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.nickname]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 更新推广资格 */
async function handleBrokerageEnabledChange(
  newEnabled: boolean,
  row: BrokerageUserRespVO,
): Promise<boolean | undefined> {
  const text = newEnabled ? '开通' : '关闭';
  try {
    await confirm(`你要将${row.nickname}的推广资格切换为【${text}】吗？`);
  } catch {
    return false;
  }
  // 更新推广资格
  await updateBrokerageEnabled({
    id: row.id!,
    enabled: newEnabled,
  });
  // 提示并返回成功
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
  return true;
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(handleBrokerageEnabledChange),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getBrokerageUserPage({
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
  } as VxeTableGridOptions<BrokerageUserRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【交易】分销返佣"
        url="https://doc.iocoder.cn/mall/trade-brokerage/"
      />
    </template>

    <!-- 创建分销员 -->
    <CreateFormModal @success="handleRefresh" />
    <!-- 修改分销员 -->
    <UpdateFormModal @success="handleRefresh" />
    <!-- 推广人列表 -->
    <UserListModal />
    <!-- 推广订单列表 -->
    <OrderListModal />
    <Grid table-title="分销用户列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['分销员']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['trade:brokerage-user:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :drop-down-actions="[
            {
              label: '推广人',
              type: 'primary',
              link: true,
              auth: ['trade:brokerage-user:user-query'],
              ifShow: hasAccessByCodes(['trade:brokerage-user:query']),
              onClick: handleOpenUserList.bind(null, row),
            },
            {
              label: '推广订单',
              type: 'primary',
              link: true,
              auth: ['trade:brokerage-user:order-query'],
              ifShow: hasAccessByCodes(['trade:brokerage-record:query']),
              onClick: handleOpenOrderList.bind(null, row),
            },
            {
              label: '修改上级推广人',
              type: 'primary',
              link: true,
              auth: ['trade:brokerage-user:update-bind-user'],
              onClick: handleUpdateForm.bind(null, row),
            },
            {
              label: '清除上级推广人',
              type: 'primary',
              link: true,
              auth: ['trade:brokerage-user:clear-bind-user'],
              ifShow: !!row.bindUserId,
              onClick: handleClearBindUser.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
