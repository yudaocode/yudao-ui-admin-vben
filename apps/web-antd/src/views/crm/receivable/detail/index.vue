<!-- 回款详情页 -->
<script lang="ts" setup>
import type { CrmOperateLogRespVO } from '#/api/crm/operate-log';
import type { CrmReceivableRespVO } from '#/api/crm/receivable';

import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import { Page, useVbenModal } from '@vben/common-ui';
import { BizTypeEnum, CrmAuditStatusEnum } from '@vben/constants';
import { useTabs } from '@vben/hooks';
import { parseId } from '@vben/utils';

import { Card, Tabs } from 'ant-design-vue';

import { getOperateLogPage } from '#/api/crm/operate-log';
import { getReceivable } from '#/api/crm/receivable';
import { useDescription } from '#/components/description';
import { OperateLog } from '#/components/operate-log';
import { ACTION_ICON, TableAction } from '#/components/table-action';
import { $t } from '#/locales';
import { PermissionList } from '#/views/crm/permission/components';

import { ReceivableForm } from '../components';
import { useDetailSchema } from './data';
import Info from './modules/info.vue';

const props = defineProps<{ id?: number }>();

const route = useRoute();
const router = useRouter();
const tabs = useTabs();

const loading = ref(false);
const receivableId = ref(0);
const detailData = ref<CrmReceivableRespVO>({} as CrmReceivableRespVO);
const logList = ref<CrmOperateLogRespVO[]>([]);
const permissionListRef = ref<InstanceType<typeof PermissionList>>();

const [Descriptions] = useDescription({
  bordered: false,
  column: 4,
  schema: useDetailSchema(),
});

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ReceivableForm,
  destroyOnClose: true,
});

/** 加载回款详情 */
async function getReceivableDetail() {
  loading.value = true;
  try {
    detailData.value = await getReceivable(receivableId.value);
    // 加载操作日志
    const res = await getOperateLogPage({
      bizType: BizTypeEnum.CRM_RECEIVABLE,
      bizId: receivableId.value,
    });
    logList.value = res.list;
  } finally {
    loading.value = false;
  }
}

/** 返回列表页 */
function handleBack() {
  tabs.closeCurrentTab();
  router.push({ name: 'CrmReceivable' });
}

/** 编辑回款 */
function handleEdit() {
  formModalApi.setData({ receivable: { id: receivableId.value } }).open();
}

/** 初始化 */
onMounted(() => {
  const id = parseId(props.id || route.params.id);
  if (!id) {
    return;
  }
  receivableId.value = id;
  getReceivableDetail();
});
</script>

<template>
  <Page auto-content-height :title="detailData?.no" :loading="loading">
    <FormModal @success="getReceivableDetail" />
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
            auth: ['crm:receivable:update'],
            ifShow:
              detailData.auditStatus === CrmAuditStatusEnum.DRAFT &&
              !!permissionListRef?.validateWrite,
            onClick: handleEdit,
          },
        ]"
      />
    </template>
    <Card class="min-h-[10%]">
      <Descriptions :data="detailData" />
    </Card>
    <Card class="mt-4 min-h-[60%]">
      <Tabs>
        <Tabs.TabPane tab="详细资料" key="1" :force-render="true">
          <Info :receivable="detailData" />
        </Tabs.TabPane>
        <Tabs.TabPane tab="操作日志" key="2" :force-render="true">
          <OperateLog :loading="loading" :log-list="logList" />
        </Tabs.TabPane>
        <Tabs.TabPane tab="团队成员" key="3" :force-render="true">
          <PermissionList
            ref="permissionListRef"
            :biz-id="receivableId"
            :biz-type="BizTypeEnum.CRM_RECEIVABLE"
            :show-action="true"
            @quit-team="handleBack"
          />
        </Tabs.TabPane>
      </Tabs>
    </Card>
  </Page>
</template>
