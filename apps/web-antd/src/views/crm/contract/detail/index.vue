<!-- 合同详情页 -->
<script lang="ts" setup>
import type { CrmContractRespVO } from '#/api/crm/contract';
import type { CrmOperateLogRespVO } from '#/api/crm/operate-log';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { Card, Tabs } from 'ant-design-vue';

import { getContract } from '#/api/crm/contract';
import { getOperateLogPage } from '#/api/crm/operate-log';
import { useDescription } from '#/components/description';
import { OperateLog } from '#/components/operate-log';
import { ACTION_ICON, TableAction } from '#/components/table-action';
import { $t } from '#/locales';
import { FollowUp } from '#/views/crm/followup/components';
import {
  PermissionList,
  TransferForm,
} from '#/views/crm/permission/components';
import { ProductDetailsList } from '#/views/crm/product/components';
import { ReceivableDetailsList } from '#/views/crm/receivable/components';
import { ReceivablePlanDetailsList } from '#/views/crm/receivable/plan/components';

import { ContractForm } from '../components';
import { useDetailSchema } from './data';
import ContractDetailsInfo from './modules/info.vue';

const props = defineProps<{ id?: number }>();

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const loading = ref(false);
const contractId = ref(0);
const detailData = ref<CrmContractRespVO>({} as CrmContractRespVO);
const logList = ref<CrmOperateLogRespVO[]>([]);
const permissionListRef = ref<InstanceType<typeof PermissionList>>();

const [Descriptions] = useDescription({
  bordered: false,
  column: 4,
  schema: useDetailSchema(),
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ContractForm,
  destroyOnClose: true,
});

const [TransferModal, transferModalApi] = useVbenModal({
  connectedComponent: TransferForm,
  destroyOnClose: true,
});

/** 加载合同详情 */
async function getContractDetail() {
  loading.value = true;
  try {
    detailData.value = await getContract(contractId.value);
    // 加载操作日志
    const res = await getOperateLogPage({
      bizType: BizTypeEnum.CRM_CONTRACT,
      bizId: contractId.value,
    });
    logList.value = res.list;
  } finally {
    loading.value = false;
  }
}

/** 返回列表页 */
function handleBack() {
  tabs.closeCurrentTab();
  router.push({ name: 'CrmContract' });
}

/** 编辑合同 */
function handleEdit() {
  formModalApi.setData({ id: contractId.value }).open();
}

/** 转移合同 */
function handleTransfer() {
  transferModalApi
    .setData({ id: contractId.value, bizType: BizTypeEnum.CRM_CONTRACT })
    .open();
}

/** 初始化 */
onMounted(() => {
  const id = parseId(props.id || route.params.id);
  if (!id) {
    return;
  }
  contractId.value = id;
  getContractDetail();
});
</script>

<template>
  <Page auto-content-height :title="detailData?.name" :loading="loading">
    <FormModal @success="getContractDetail" />
    <TransferModal @success="handleBack" />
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
            auth: ['crm:contract:update'],
            ifShow: permissionListRef?.validateWrite,
            onClick: handleEdit,
          },
          {
            label: '转移',
            type: 'primary',
            auth: ['crm:contract:update'],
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
          <FollowUp :biz-id="contractId" :biz-type="BizTypeEnum.CRM_CONTRACT" />
        </Tabs.TabPane>
        <Tabs.TabPane tab="基本信息" key="2" :force-render="true">
          <ContractDetailsInfo :contract="detailData" />
        </Tabs.TabPane>
        <Tabs.TabPane tab="产品" key="3" :force-render="true">
          <ProductDetailsList
            :biz-id="contractId"
            :biz-type="BizTypeEnum.CRM_CONTRACT"
          />
        </Tabs.TabPane>
        <Tabs.TabPane
          tab="回款"
          key="4"
          :force-render="true"
          v-if="detailData.customerId"
        >
          <ReceivablePlanDetailsList
            :contract-id="contractId"
            :customer-id="detailData.customerId"
          />
          <ReceivableDetailsList
            :contract-id="contractId"
            :customer-id="detailData.customerId"
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="团队成员" key="5" :force-render="true">
          <PermissionList
            ref="permissionListRef"
            :biz-id="contractId"
            :biz-type="BizTypeEnum.CRM_CONTRACT"
            :show-action="true"
            @quit-team="handleBack"
          />
        </Tabs.TabPane>
        <Tabs.TabPane tab="操作日志" key="6" :force-render="true">
          <OperateLog :loading="loading" :log-list="logList" />
        </Tabs.TabPane>
      </Tabs>
    </Card>
  </Page>
</template>
