<!-- 会员用户列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MemberUserRespVO } from '#/api/member/user';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { isEmpty } from '@vben/utils';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getUserPage } from '#/api/member/user';
import { $t } from '#/locales';

import { CouponSendForm } from '../../mall/promotion/coupon/components';
import { UserForm } from './components';
import { useGridColumns, useGridFormSchema } from './data';
import BalanceForm from './modules/balance-form.vue';
import LevelForm from './modules/level-form.vue';
import PointForm from './modules/point-form.vue';

const router = useRouter();
const checkedIds = ref<number[]>([]);

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: UserForm,
  destroyOnClose: true,
});

const [PointFormModal, pointFormModalApi] = useVbenModal({
  connectedComponent: PointForm,
  destroyOnClose: true,
});

const [BalanceFormModal, balanceFormModalApi] = useVbenModal({
  connectedComponent: BalanceForm,
  destroyOnClose: true,
});

const [LevelFormModal, levelFormModalApi] = useVbenModal({
  connectedComponent: LevelForm,
  destroyOnClose: true,
});

const [CouponSendFormModal, couponSendFormModalApi] = useVbenModal({
  connectedComponent: CouponSendForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 查看会员详情 */
function handleDetail(row: MemberUserRespVO) {
  router.push({
    name: 'MemberUserDetail',
    query: {
      id: row.id,
    },
  });
}

/** 编辑会员用户 */
function handleEdit(row: MemberUserRespVO) {
  formModalApi.setData({ id: row.id }).open();
}

/** 修改会员等级 */
function handleUpdateLevel(row: MemberUserRespVO) {
  levelFormModalApi.setData({ id: row.id }).open();
}

/** 修改会员积分 */
function handleUpdatePoint(row: MemberUserRespVO) {
  pointFormModalApi.setData({ id: row.id }).open();
}

/** 修改会员余额 */
function handleUpdateBalance(row: MemberUserRespVO) {
  balanceFormModalApi.setData({ id: row.id }).open();
}

/** 发送优惠券 */
async function handleSendCoupon() {
  const userIds = (gridApi.grid?.getCheckboxRecords() ?? []).map(
    (row: MemberUserRespVO) => row.id!,
  );
  if (userIds.length === 0) {
    return;
  }
  couponSendFormModalApi
    .setData({
      userIds,
    })
    .open();
}

/** 记录勾选的会员编号 */
function handleRowCheckboxChange({ records }: { records: MemberUserRespVO[] }) {
  checkedIds.value = records.map((item) => item.id!);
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
          checkedIds.value = [];
          return await getUserPage({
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
  } as VxeTableGridOptions<MemberUserRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="会员用户、标签、分组"
        url="https://doc.iocoder.cn/member/user/"
      />
    </template>

    <FormModal @success="handleRefresh" />
    <PointFormModal @success="handleRefresh" />
    <BalanceFormModal @success="handleRefresh" />
    <LevelFormModal @success="handleRefresh" />
    <CouponSendFormModal />
    <Grid table-title="会员列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '发送优惠券',
              type: 'primary',
              icon: 'lucide:mouse-pointer-2',
              disabled: isEmpty(checkedIds),
              auth: ['promotion:coupon:send'],
              onClick: handleSendCoupon,
            },
          ]"
        />
      </template>

      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              onClick: handleDetail.bind(null, row),
            },
          ]"
          :drop-down-actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              auth: ['member:user:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: '修改等级',
              type: 'primary',
              link: true,
              auth: ['member:user:update-level'],
              onClick: handleUpdateLevel.bind(null, row),
            },
            {
              label: '修改积分',
              type: 'primary',
              link: true,
              auth: ['member:user:update-point'],
              onClick: handleUpdatePoint.bind(null, row),
            },
            {
              label: '修改余额',
              type: 'primary',
              link: true,
              auth: ['pay:wallet:update-balance'],
              onClick: handleUpdateBalance.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
