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

import { ElCard, ElTabPane, ElTabs } from 'element-plus';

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
const activeTabName = ref('1');

const [Descriptions] = useDescription({
  border: false,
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
    <ElCard class="min-h-[10%]">
      <Descriptions :data="detailData" />
    </ElCard>
    <ElCard class="mt-4 min-h-[60%]">
      <ElTabs v-model:model-value="activeTabName">
        <ElTabPane label="跟进记录" name="1">
          <FollowUp :biz-id="businessId" :biz-type="BizTypeEnum.CRM_BUSINESS" />
        </ElTabPane>
        <ElTabPane label="详细资料" name="2">
          <BusinessDetailsInfo :business="detailData" />
        </ElTabPane>
        <ElTabPane label="联系人" name="3">
          <ContactDetailsList
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
            :business-id="businessId"
            :customer-id="detailData.customerId"
          />
        </ElTabPane>
        <ElTabPane label="产品" name="4">
          <ProductDetailsList
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
            :business="detailData"
          />
        </ElTabPane>
        <ElTabPane label="合同" name="5">
          <ContractDetailsList
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
          />
        </ElTabPane>
        <ElTabPane label="操作日志" name="6">
          <OperateLog :loading="loading" :log-list="logList" />
        </ElTabPane>
        <ElTabPane label="团队成员" name="7">
          <PermissionList
            ref="permissionListRef"
            :biz-id="businessId"
            :biz-type="BizTypeEnum.CRM_BUSINESS"
            :show-action="true"
            @quit-team="handleBack"
          />
        </ElTabPane>
      </ElTabs>
    </ElCard>
  </Page>
</template>
