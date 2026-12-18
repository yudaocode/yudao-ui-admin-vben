<!-- 商机详情页 -->
<script lang="ts" setup>
import type { CrmBusinessRespVO } from '#/api/crm/business';
import type { CrmOperateLogRespVO } from '#/api/crm/operate-log';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { Card, Tabs } from 'ant-design-vue';

import { getBusiness } from '#/api/crm/business';
import { getOperateLogPage } from '#/api/crm/operate-log';
import { useDescription } from '#/components/description';
import { OperateLog } from '#/components/operate-log';
import { ACTION_ICON, TableAction } from '#/components/table-action';
import { $t } from '#/locales';
import { ContactDetailsList } from '#/views/crm/contact/components';
import { ContractDetailsList } from '#/views/crm/contract/components';
import { FollowUp } from '#/views/crm/followup/components';
import {
  PermissionList,
  TransferForm,
} from '#/views/crm/permission/components';
import { ProductDetailsList } from '#/views/crm/product/components';

import { BusinessForm } from '../components';
import { useDetailSchema } from './data';
import BusinessDetailsInfo from './modules/info.vue';
import UpStatusForm from './modules/status-form.vue';

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const loading = ref(false);
const businessId = ref(0);
const detailData = ref<CrmBusinessRespVO>({} as CrmBusinessRespVO);
const logList = ref<CrmOperateLogRespVO[]>([]);
const permissionListRef = ref<InstanceType<typeof PermissionList>>();

const [Descriptions] = useDescription({
  bordered: false,
  column: 4,
  schema: useDetailSchema(),
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: BusinessForm,
  destroyOnClose: true,
});

const [TransferModal, transferModalApi] = useVbenModal({
  connectedComponent: TransferForm,
  destroyOnClose: true,
});

const [UpStatusModal, upStatusModalApi] = useVbenModal({
  connectedComponent: UpStatusForm,
  destroyOnClose: true,
});

/** 加载商机详情 */
async function getBusinessDetail() {
  loading.value = true;
  try {
    detailData.value = await getBusiness(businessId.value);
    // 加载操作日志
    const res = await getOperateLogPage({
      bizType: BizTypeEnum.CRM_BUSINESS,
      bizId: businessId.value,
    });
    logList.value = res.list;
  } finally {
    loading.value = false;
  }
}

/** 返回列表页 */
function handleBack() {
  tabs.closeCurrentTab();
  router.push({ name: 'CrmBusiness' });
}

/** 编辑商机 */
function handleEdit() {
  formModalApi.setData({ id: businessId.value }).open();
}

/** 转移商机 */
function handleTransfer() {
  transferModalApi
    .setData({ id: businessId.value, bizType: BizTypeEnum.CRM_BUSINESS })
    .open();
}

/** 变更商机状态 */
async function handleUpdateStatus() {
  upStatusModalApi.setData(detailData.value).open();
}

/** 初始化 */
onMounted(() => {
  const id = parseId(route.params.id);
  if (!id) {
    return;
  }
  businessId.value = id;
  getBusinessDetail();
});
</script>

<template>
  <Page auto-content-height :title="detailData?.name" :loading="loading">
    <FormModal @success="getBusinessDetail" />
    <TransferModal @success="handleBack" />
    <UpStatusModal @success="getBusinessDetail" />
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
            auth: ['crm:business:update'],
            ifShow: permissionListRef?.validateWrite,
            onClick: handleEdit,
          },
          {
            label: '变更商机状态',
            type: 'primary',
            auth: ['crm:business:update'],
            ifShow: permissionListRef?.validateWrite,
            disabled: !!detailData.endStatus,
            onClick: handleUpdateStatus,
          },
          {
            label: '转移',
            type: 'primary',
            auth: ['crm:business:update'],
            ifShow: permissionListRef?.validateOwnerUser,
            onClick: handleTransfer,
          },
        ]"
      />
    </template>
    <Card class="min-h-[10%]">
      <Descriptions :data="detailData" />
    </Card>
    <Card class="mt-4 min-h-[60%]">
      <Tabs>
        <Tabs.TabPane tab="跟进记录" key="1" :force-render="true">
          <FollowUp :biz-id="businessId" :biz-type="BizTypeEnum.CRM_BUSINESS" />
        </Tabs.TabPane>
        <Tabs.TabPane tab="详细资料" key="2" :force-render="true">
          <BusinessDetailsInfo :business="detailData" />
        </Tabs.TabPane>
        <Tabs.TabPane tab="联系人" key="3" :force-render="true">
          <ContactDetailsList
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
            :business-id="businessId"
            :customer-id="detailData.customerId"
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="产品" key="4" :force-render="true">
          <ProductDetailsList
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
            :business="detailData"
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="合同" key="5" :force-render="true">
          <ContractDetailsList
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="操作日志" key="6" :force-render="true">
          <OperateLog :loading="loading" :log-list="logList" />
        </Tabs.TabPane>
        <Tabs.TabPane tab="团队成员" key="7" :force-render="true">
          <PermissionList
            ref="permissionListRef"
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
            :show-action="true"
            @quit-team="handleBack"
          />
        </Tabs.TabPane>
      </Tabs>
    </Card>
  </Page>
</template>
