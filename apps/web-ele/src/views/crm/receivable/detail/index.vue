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

import { ElCard, ElTabPane, ElTabs } from 'element-plus';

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
const activeTabName = ref('1');

const [Descriptions] = useDescription({
  border: false,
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
    <ElCard class="min-h-[10%]">
      <Descriptions :data="detailData" />
    </ElCard>
    <ElCard class="mt-4 min-h-[60%]">
      <ElTabs v-model:model-value="activeTabName">
        <ElTabPane label="详细资料" name="1" :lazy="false">
          <Info :receivable="detailData" />
        </ElTabPane>
        <ElTabPane label="操作日志" name="2" :lazy="false">
          <OperateLog :loading="loading" :log-list="logList" />
        </ElTabPane>
        <ElTabPane label="团队成员" name="3" :lazy="false">
          <PermissionList
            ref="permissionListRef"
            :biz-id="receivableId"
            :biz-type="BizTypeEnum.CRM_RECEIVABLE"
            :show-action="true"
            @quit-team="handleBack"
          />
        </ElTabPane>
      </ElTabs>
    </ElCard>
  </Page>
</template>
