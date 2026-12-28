<!-- 会员详情页 -->
<script lang="ts" setup>
import type { MemberUserRespVO } from '#/api/member/user';
import type { PayWalletRespVO } from '#/api/pay/wallet/balance';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { Button, Card, message, TabPane, Tabs } from 'ant-design-vue';

import { getUser } from '#/api/member/user';
import { getWallet } from '#/api/pay/wallet/balance';
import { $t } from '#/locales';

import { AccountInfo, BasicInfo, UserForm } from '../components';
import AddressList from './modules/address-list.vue';
import AfterSaleList from './modules/after-sale-list.vue';
import BalanceList from './modules/balance-list.vue';
import BrokerageList from './modules/brokerage-list.vue';
import CouponList from './modules/coupon-list.vue';
import ExperienceRecordList from './modules/experience-record-list.vue';
import FavoriteList from './modules/favorite-list.vue';
import OrderList from './modules/order-list.vue';
import PointList from './modules/point-list.vue';
import SignList from './modules/sign-list.vue';

const route = useRoute();
const { closeCurrentTab, refreshTab } = useTabs();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: UserForm,
  destroyOnClose: true,
});

const userId = parseId(route.query.id) as number;
const detailData = ref<MemberUserRespVO>();
const wallet = ref<PayWalletRespVO>();

/** 加载会员详情 */
async function getDetail() {
  if (!userId) {
    message.error('参数错误，会员编号不能为空！');
    await closeCurrentTab();
    return;
  }
  const user = await getUser(userId);
  if (!user) {
    message.error('会员不存在');
    await closeCurrentTab();
    return;
  }
  detailData.value = user;
  wallet.value = (await getWallet({ userId })) || {
    balance: 0,
    totalExpense: 0,
    totalRecharge: 0,
  };
}

/** 编辑会员 */
function handleEdit() {
  formModalApi.setData({ id: detailData.value?.id }).open();
}

/** 初始化 */
onMounted(getDetail);
</script>

<template>
  <Page auto-content-height>
    <div class="flex">
      <BasicInfo
        v-if="detailData"
        class="w-3/5"
        :user="detailData"
        mode="member"
      >
        <template #title> 基本信息 </template>
        <template #extra>
          <Button type="primary" @click="handleEdit">
            {{ $t('common.edit') }}
          </Button>
        </template>
      </BasicInfo>
      <AccountInfo
        v-if="detailData && wallet"
        class="ml-4 w-2/5"
        :user="detailData"
        :wallet="wallet"
      >
        <template #title> 账户信息 </template>
      </AccountInfo>
    </div>
    <div class="mt-4">
      <Card title="账户明细">
        <Tabs>
          <TabPane tab="积分" key="PointList">
            <PointList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="签到" key="SignList">
            <SignList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="成长值" key="ExperienceRecordList">
            <ExperienceRecordList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="余额" key="BalanceList">
            <BalanceList
              v-if="wallet?.id"
              class="h-full"
              :wallet-id="wallet.id"
            />
          </TabPane>
          <TabPane tab="收货地址" key="AddressList">
            <AddressList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="订单管理" key="OrderList">
            <OrderList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="售后管理" key="AfterSaleList">
            <AfterSaleList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="收藏记录" key="FavoriteList">
            <FavoriteList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="优惠劵" key="CouponList">
            <CouponList class="h-full" :user-id="userId" />
          </TabPane>
          <TabPane tab="推广用户" key="BrokerageList">
            <BrokerageList class="h-full" :user-id="userId" />
          </TabPane>
        </Tabs>
      </Card>
    </div>

    <!-- 表单弹窗 -->
    <FormModal @success="refreshTab" />
  </Page>
</template>
