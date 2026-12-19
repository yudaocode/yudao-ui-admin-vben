<!-- 回款计划详情页 -->
<script lang="ts" setup>
import type { CrmOperateLogRespVO } from '#/api/crm/operate-log';
import type { CrmReceivablePlanRespVO } from '#/api/crm/receivable/plan';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { BizTypeEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { ElCard, ElTabPane, ElTabs } from 'element-plus';

import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import { getOperateLogPage } from '#/api/crm/operate-log';
import { getReceivablePlan } from '#/api/crm/receivable/plan';
import { useDescription } from '#/components/description';
import { OperateLog } from '#/components/operate-log';
import { $t } from '#/locales';
import { PermissionList } from '#/views/crm/permission/components';

import { ReceivablePlanForm } from '../components';
import { useDetailSchema } from './data';
import ReceivablePlanDetailsInfo from './modules/info.vue';

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const loading = ref(false);
const receivablePlanId = ref(0);
const detailData = ref<CrmReceivablePlanRespVO>({} as CrmReceivablePlanRespVO);
const activeTabName = ref('1');
const logList = ref<CrmOperateLogRespVO[]>([]);
const permissionListRef = ref<InstanceType<typeof PermissionList>>();

/** 校验编辑权限 */
function validateWrite() {
  return permissionListRef.value?.validateWrite;
}

const [Descriptions] = useDescription({
  border: false,
  column: 4,
  schema: useDetailSchema(),
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ReceivablePlanForm,
  destroyOnClose: true,
});

/** 加载回款计划详情 */
async function getReceivablePlanDetail() {
  loading.value = true;
  try {
    detailData.value = await getReceivablePlan(receivablePlanId.value);
    // 加载操作日志
    const res = await getOperateLogPage({
      bizType: BizTypeEnum.CRM_RECEIVABLE_PLAN,
      bizId: receivablePlanId.value,
    });
    logList.value = res.list;
  } finally {
    loading.value = false;
  }
}

/** 返回列表页 */
function handleBack() {
  tabs.closeCurrentTab();
  router.push({ name: 'CrmReceivablePlan' });
}

/** 编辑回款计划 */
function handleEdit() {
  formModalApi.setData({ id: receivablePlanId.value }).open();
}

/** 初始化 */
onMounted(() => {
  const id = parseId(route.params.id);
  if (!id) {
    return;
  }
  receivablePlanId.value = id;
  getReceivablePlanDetail();
});
</script>

<template>
  <Page
    auto-content-height
    :title="`第 ${detailData?.period} 期`"
    :loading="loading"
  >
    <FormModal @success="getReceivablePlanDetail" />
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
            disabled: !validateWrite(),
            onClick: handleEdit,
            auth: ['crm:receivable-plan:update'],
          },
        ]"
      />
    </template>
    <ElCard class="min-h-[10%]">
      <Descriptions :data="detailData" />
    </ElCard>
    <ElCard class="mt-4 min-h-[60%]">
      <ElTabs v-model:model-value="activeTabName">
        <ElTabPane label="详细资料" name="1" :lazy="false">
          <ReceivablePlanDetailsInfo :receivable-plan="detailData" />
        </ElTabPane>
        <ElTabPane label="操作日志" name="2" :lazy="false">
          <OperateLog :loading="loading" :log-list="logList" />
        </ElTabPane>
        <ElTabPane label="团队成员" name="3" :lazy="false">
          <PermissionList
            ref="permissionListRef"
            :biz-id="receivablePlanId"
            :biz-type="BizTypeEnum.CRM_RECEIVABLE_PLAN"
            :show-action="true"
            @quit-team="handleBack"
          />
        </ElTabPane>
      </ElTabs>
    </ElCard>
  </Page>
</template>
