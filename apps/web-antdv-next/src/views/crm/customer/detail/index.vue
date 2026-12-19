<!-- 客户详情页 -->
<script lang="ts" setup>
import type { CrmCustomerRespVO } from '#/api/crm/customer';
import type { CrmOperateLogRespVO } from '#/api/crm/operate-log';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { Card, message, Tabs } from 'antdv-next';

import {
  getCustomer,
  lockCustomer,
  putCustomerPool,
  receiveCustomer,
  updateCustomerDealStatus,
} from '#/api/crm/customer';
import { getOperateLogPage } from '#/api/crm/operate-log';
import { useDescription } from '#/components/description';
import { OperateLog } from '#/components/operate-log';
import { ACTION_ICON, TableAction } from '#/components/table-action';
import { $t } from '#/locales';
import { BusinessDetailsList } from '#/views/crm/business/components';
import { ContactDetailsList } from '#/views/crm/contact/components';
import { ContractDetailsList } from '#/views/crm/contract/components';
import { FollowUp } from '#/views/crm/followup/components';
import {
  PermissionList,
  TransferForm,
} from '#/views/crm/permission/components';
import { ReceivableDetailsList } from '#/views/crm/receivable/components';
import { ReceivablePlanDetailsList } from '#/views/crm/receivable/plan/components';

import { CustomerForm } from '../components';
import { useDetailSchema } from './data';
import DistributeForm from './modules/distribute-form.vue';
import Info from './modules/info.vue';

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const loading = ref(false);
const customerId = ref(0);
const detailData = ref<CrmCustomerRespVO>({} as CrmCustomerRespVO);
const logList = ref<CrmOperateLogRespVO[]>([]);
const permissionListRef = ref<InstanceType<typeof PermissionList>>();
const customerTabItems = [
  { key: '1', label: '跟进记录', forceRender: true },
  { key: '2', label: '基本信息', forceRender: true },
  { key: '3', label: '联系人', forceRender: true },
  { key: '4', label: '团队成员', forceRender: true },
  { key: '5', label: '商机', forceRender: true },
  { key: '6', label: '合同', forceRender: true },
  { key: '7', label: '回款', forceRender: true },
  { key: '8', label: '操作日志', forceRender: true },
];

const [Descriptions] = useDescription({
  bordered: false,
  column: 4,
  schema: useDetailSchema(),
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: CustomerForm,
  destroyOnClose: true,
});

const [TransferModal, transferModalApi] = useVbenModal({
  connectedComponent: TransferForm,
  destroyOnClose: true,
});

const [DistributeModal, distributeModalApi] = useVbenModal({
  connectedComponent: DistributeForm,
  destroyOnClose: true,
});

/** 加载客户详情 */
async function getCustomerDetail() {
  loading.value = true;
  try {
    detailData.value = await getCustomer(customerId.value);
    // 加载操作日志
    const res = await getOperateLogPage({
      bizType: BizTypeEnum.CRM_CUSTOMER,
      bizId: customerId.value,
    });
    logList.value = res.list;
  } finally {
    loading.value = false;
  }
}

/** 返回列表页 */
function handleBack() {
  tabs.closeCurrentTab();
  router.push({ name: 'CrmCustomer' });
}

/** 编辑客户 */
function handleEdit() {
  formModalApi.setData({ id: customerId.value }).open();
}

/** 转移客户 */
function handleTransfer() {
  transferModalApi
    .setData({ id: customerId.value, bizType: BizTypeEnum.CRM_CUSTOMER })
    .open();
}

/** 锁定或解锁客户 */
async function handleLock(lockStatus: boolean): Promise<boolean | undefined> {
  try {
    await confirm(
      `确定${lockStatus ? '锁定' : '解锁'}客户【${detailData.value.name}】吗？`,
    );
  } catch {
    return false;
  }
  await lockCustomer(customerId.value, lockStatus);
  // 提示并返回成功
  message.success(lockStatus ? '锁定客户成功' : '解锁客户成功');
  await getCustomerDetail();
  return true;
}

/** 领取客户 */
async function handleReceive(): Promise<boolean | undefined> {
  try {
    await confirm(`确定领取客户【${detailData.value.name}】吗？`);
  } catch {
    return false;
  }
  await receiveCustomer([customerId.value]);
  // 提示并返回成功
  message.success('领取客户成功');
  await getCustomerDetail();
  return true;
}

/** 分配公海客户 */
function handleDistributeForm() {
  distributeModalApi.setData({ id: customerId.value }).open();
}

/** 客户放入公海 */
async function handlePutPool(): Promise<boolean | undefined> {
  try {
    await confirm(`确定将客户【${detailData.value.name}】放入公海吗？`);
  } catch {
    return false;
  }
  await putCustomerPool(customerId.value);
  // 提示并返回成功
  message.success('放入公海成功');
  handleBack();
  return true;
}

/** 更新客户成交状态 */
async function handleUpdateDealStatus(): Promise<boolean | undefined> {
  const dealStatus = !detailData.value.dealStatus;
  try {
    await confirm(
      `确定更新成交状态为【${dealStatus ? '已成交' : '未成交'}】吗？`,
    );
  } catch {
    return false;
  }
  await updateCustomerDealStatus(customerId.value, dealStatus);
  // 提示并返回成功
  message.success('更新成交状态成功');
  await getCustomerDetail();
  return true;
}

/** 初始化 */
onMounted(() => {
  const id = parseId(route.params.id);
  if (!id) {
    return;
  }
  customerId.value = id;
  getCustomerDetail();
});
</script>

<template>
  <Page auto-content-height :title="detailData?.name" :loading="loading">
    <FormModal @success="getCustomerDetail" />
    <TransferModal @success="handleBack" />
    <DistributeModal @success="getCustomerDetail" />
    <template #extra>
      <TableAction
        :actions="[
          {
            label: '返回',
            type: 'default',
            icon: 'lucide:arrow-left',
            onClick: handleBack,
          },
          {
            label: $t('ui.actionTitle.edit'),
            type: 'primary',
            icon: ACTION_ICON.EDIT,
            auth: ['crm:customer:update'],
            ifShow: permissionListRef?.validateWrite,
            onClick: handleEdit,
          },
          {
            label: '转移',
            type: 'primary',
            auth: ['crm:customer:update'],
            ifShow: permissionListRef?.validateOwnerUser,
            onClick: handleTransfer,
          },
          {
            label: '更改成交状态',
            type: 'default',
            ifShow: permissionListRef?.validateWrite,
            onClick: handleUpdateDealStatus,
          },
          {
            label: '锁定',
            type: 'default',
            auth: ['crm:customer:update'],
            ifShow:
              !detailData.lockStatus && permissionListRef?.validateOwnerUser,
            onClick: handleLock.bind(null, true),
          },
          {
            label: '解锁',
            type: 'default',
            auth: ['crm:customer:update'],
            ifShow:
              detailData.lockStatus && permissionListRef?.validateOwnerUser,
            onClick: handleLock.bind(null, false),
          },
          {
            label: '领取',
            type: 'primary',
            auth: ['crm:customer:receive'],
            ifShow: !detailData.ownerUserId,
            onClick: handleReceive,
          },
          {
            label: '分配',
            type: 'default',
            auth: ['crm:customer:distribute'],
            ifShow: !detailData.ownerUserId,
            onClick: handleDistributeForm,
          },
          {
            label: '放入公海',
            type: 'default',
            auth: ['crm:customer:update'],
            ifShow:
              !!detailData.ownerUserId && permissionListRef?.validateOwnerUser,
            onClick: handlePutPool,
          },
        ]"
      />
    </template>
    <Card class="min-h-[10%]">
      <Descriptions :data="detailData" />
    </Card>
    <Card class="mt-4 min-h-[60%]">
      <Tabs :items="customerTabItems">
        <template #contentRender="{ item }">
          <FollowUp
            v-if="item.key === '1'"
            :biz-id="customerId"
            :biz-type="BizTypeEnum.CRM_CUSTOMER"
          />
          <Info v-else-if="item.key === '2'" :customer="detailData" />
          <ContactDetailsList
            v-else-if="item.key === '3'"
            :biz-id="customerId"
            :biz-type="BizTypeEnum.CRM_CUSTOMER"
            :customer-id="customerId"
          />
          <PermissionList
            v-else-if="item.key === '4'"
            ref="permissionListRef"
            :biz-id="customerId"
            :biz-type="BizTypeEnum.CRM_CUSTOMER"
            :show-action="!permissionListRef?.isPool"
            @quit-team="handleBack"
          />
          <BusinessDetailsList
            v-else-if="item.key === '5'"
            :biz-id="customerId"
            :biz-type="BizTypeEnum.CRM_CUSTOMER"
            :customer-id="customerId"
          />
          <ContractDetailsList
            v-else-if="item.key === '6'"
            :biz-id="customerId"
            :biz-type="BizTypeEnum.CRM_CUSTOMER"
          />
          <template v-else-if="item.key === '7'">
            <ReceivablePlanDetailsList :customer-id="customerId" />
            <ReceivableDetailsList :customer-id="customerId" />
          </template>
          <OperateLog
            v-else-if="item.key === '8'"
            :loading="loading"
            :log-list="logList"
          />
        </template>
      </Tabs>
    </Card>
  </Page>
</template>
