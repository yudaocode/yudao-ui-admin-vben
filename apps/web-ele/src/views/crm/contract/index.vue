<!-- 合同列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmContractRespVO } from '#/api/crm/contract';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { download } from '@vben/utils';

import {
  ElButton,
  ElLoading,
  ElMessage,
  ElTabPane,
  ElTabs,
} from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteContract,
  exportContract,
  getContractPage,
  submitContract,
} from '#/api/crm/contract';
import { $t } from '#/locales';

import { ContractForm } from './components';
import { useGridColumns, useGridFormSchema } from './data';

const { push } = useRouter();
const sceneType = ref('1');

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ContractForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑合同 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 查看合同详情 */
function handleDetail(row: CrmContractRespVO) {
  push({ name: 'CrmContractDetail', params: { id: row.id } });
}

/** 查看客户详情 */
function handleCustomerDetail(row: CrmContractRespVO) {
  push({ name: 'CrmCustomerDetail', params: { id: row.customerId } });
}

/** 查看联系人详情 */
function handleContactDetail(row: CrmContractRespVO) {
  push({ name: 'CrmContactDetail', params: { id: row.signContactId } });
}

/** 查看商机详情 */
function handleBusinessDetail(row: CrmContractRespVO) {
  push({ name: 'CrmBusinessDetail', params: { id: row.businessId } });
}

/** 删除合同 */
async function handleDelete(row: CrmContractRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteContract(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出合同 */
async function handleExport() {
  const formValues = await gridApi.formApi.getValues();
  const data = await exportContract({
    sceneType: Number(sceneType.value),
    ...formValues,
  });
  download.excel(data, '合同.xls');
}

/** 提交合同审批 */
async function handleSubmit(row: CrmContractRespVO) {
  const loadingInstance = ElLoading.service({
    text: '提交审核中...',
  });
  try {
    await submitContract(row.id);
    ElMessage.success('提交审核成功');
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 查看审批详情 */
function handleProcessDetail(row: CrmContractRespVO) {
  push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId },
  });
}

/** 切换场景类型 */
function handleChangeSceneType(key: number | string) {
  sceneType.value = key.toString();
  gridApi.query();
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
          return await getContractPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            sceneType: Number(sceneType.value),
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
  } as VxeTableGridOptions<CrmContractRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【合同】合同管理、合同提醒"
        url="https://doc.iocoder.cn/crm/contract/"
      />
      <DocAlert
        title="【通用】数据权限"
        url="https://doc.iocoder.cn/crm/permission/"
      />
    </template>

    <Grid>
      <template #toolbar-actions>
        <ElTabs
          class="w-full"
          v-model:model-value="sceneType"
          @tab-change="handleChangeSceneType"
        >
          <ElTabPane label="我负责的" name="1" />
          <ElTabPane label="我参与的" name="2" />
          <ElTabPane label="下属负责的" name="3" />
        </ElTabs>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['合同']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['crm:contract:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['crm:contract:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #name="{ row }">
        <ElButton type="primary" link @click="handleDetail(row)">
          {{ row.name }}
        </ElButton>
      </template>
      <template #customerName="{ row }">
        <ElButton type="primary" link @click="handleCustomerDetail(row)">
          {{ row.customerName }}
        </ElButton>
      </template>
      <template #businessName="{ row }">
        <ElButton type="primary" link @click="handleBusinessDetail(row)">
          {{ row.businessName }}
        </ElButton>
      </template>
      <template #signContactName="{ row }">
        <ElButton type="primary" link @click="handleContactDetail(row)">
          {{ row.signContactName }}
        </ElButton>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['crm:contract:query'],
              onClick: handleDetail.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['crm:contract:update'],
              onClick: () => handleForm(row.id),
              ifShow: row.auditStatus === 0,
            },
            {
              label: '提交审核',
              type: 'primary',
              link: true,
              auth: ['crm:contract:update'],
              ifShow: row.auditStatus === 0,
              popConfirm: {
                title: `您确定提交【${row.name}】审核吗？`,
                confirm: handleSubmit.bind(null, row),
              },
            },
            {
              label: '查看审批',
              type: 'primary',
              link: true,
              auth: ['crm:contract:update'],
              onClick: handleProcessDetail.bind(null, row),
              ifShow: row.auditStatus !== 0,
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              auth: ['crm:contract:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Page>
</template>
