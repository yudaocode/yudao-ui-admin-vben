<!-- 会员详情页 -->
<script lang="ts" setup>
import type { MemberUserRespVO } from '#/api/member/user';
import type { PayWalletRespVO } from '#/api/pay/wallet/balance';

import { onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { ElButton, ElCard, ElMessage, ElTabPane, ElTabs } from 'element-plus';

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
const activeName = ref('PointList');

/** 加载会员详情 */
async function getDetail() {
  if (!userId) {
    ElMessage.error('参数错误，会员编号不能为空！');
    await closeCurrentTab();
    return;
  }
  const user = await getUser(userId);
  if (!user) {
    ElMessage.error('会员不存在');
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
          <ElButton type="primary" @click="handleEdit">
            {{ $t('common.edit') }}
          </ElButton>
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
      <ElCard header="账户明细">
        <ElTabs v-model="activeName">
          <ElTabPane label="积分" name="PointList">
            <PointList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="签到" name="SignList" lazy>
            <SignList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="成长值" name="ExperienceRecordList" lazy>
            <ExperienceRecordList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="余额" name="BalanceList" lazy>
            <BalanceList
              v-if="wallet?.id"
              class="h-full"
              :wallet-id="wallet.id"
            />
          </ElTabPane>
          <ElTabPane label="收货地址" name="AddressList" lazy>
            <AddressList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="订单管理" name="OrderList" lazy>
            <OrderList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="售后管理" name="AfterSaleList" lazy>
            <AfterSaleList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="收藏记录" name="FavoriteList" lazy>
            <FavoriteList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="优惠劵" name="CouponList" lazy>
            <CouponList class="h-full" :user-id="userId" />
          </ElTabPane>
          <ElTabPane label="推广用户" name="BrokerageList" lazy>
            <BrokerageList class="h-full" :user-id="userId" />
          </ElTabPane>
        </ElTabs>
      </ElCard>
    </div>

    <!-- 表单弹窗 -->
    <FormModal @success="refreshTab" />
  </Page>
</template>
