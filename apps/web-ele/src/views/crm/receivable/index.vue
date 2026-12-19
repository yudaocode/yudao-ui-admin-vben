<!-- 回款列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { CrmReceivableRespVO } from '#/api/crm/receivable';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { CrmAuditStatusEnum } from '@vben/constants';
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
  deleteReceivable,
  exportReceivable,
  getReceivablePage,
  submitReceivable,
} from '#/api/crm/receivable';
import { $t } from '#/locales';

import { ReceivableForm } from './components';
import { useGridColumns, useGridFormSchema } from './data';

const { push } = useRouter();
const sceneType = ref('1');

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: ReceivableForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增回款 */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 编辑回款 */
function handleEdit(row: CrmReceivableRespVO) {
  formModalApi.setData({ receivable: row }).open();
}

/** 查看回款详情 */
function handleDetail(row: CrmReceivableRespVO) {
  push({ name: 'CrmReceivableDetail', params: { id: row.id } });
}

/** 删除回款 */
async function handleDelete(row: CrmReceivableRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.no]),
  });
  try {
    // 发起删除
    await deleteReceivable(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.no]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出回款 */
async function handleExport() {
  const formValues = await gridApi.formApi.getValues();
  const data = await exportReceivable({
    sceneType: Number(sceneType.value),
    ...formValues,
  });
  download.excel(data, '回款.xls');
}

/** 提交回款审批 */
async function handleSubmit(row: CrmReceivableRespVO) {
  const loadingInstance = ElLoading.service({
    text: '提交审核中...',
  });
  try {
    await submitReceivable(row.id);
    ElMessage.success('提交审核成功');
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 查看客户详情 */
function handleCustomerDetail(row: CrmReceivableRespVO) {
  push({ name: 'CrmCustomerDetail', params: { id: row.customerId } });
}

/** 查看合同详情 */
function handleContractDetail(row: CrmReceivableRespVO) {
  push({ name: 'CrmContractDetail', params: { id: row.contractId } });
}

/** 查看审批详情 */
function handleProcessDetail(row: CrmReceivableRespVO) {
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
        query: async ({ page }, formValues) =>
          getReceivablePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            sceneType: Number(sceneType.value),
            ...formValues,
          }),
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
  } as VxeTableGridOptions<CrmReceivableRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【回款】回款管理、回款计划"
        url="https://doc.iocoder.cn/crm/receivable/"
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
          @tab-change="handleChangeSceneType"
          v-model:model-value="sceneType"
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
              label: $t('ui.actionTitle.create', ['回款']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['crm:receivable:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['crm:receivable:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #no="{ row }">
        <ElButton type="primary" link @click="handleDetail(row)">
          {{ row.no }}
        </ElButton>
      </template>
      <template #customerName="{ row }">
        <ElButton type="primary" link @click="handleCustomerDetail(row)">
          {{ row.customerName }}
        </ElButton>
      </template>
      <template #contractNo="{ row }">
        <ElButton
          v-if="row.contract"
          type="primary"
          link
          @click="handleContractDetail(row)"
        >
          {{ row.contract.no }}
        </ElButton>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['crm:receivable:update'],
              ifShow: row.auditStatus === CrmAuditStatusEnum.DRAFT,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: '提交审核',
              type: 'primary',
              link: true,
              auth: ['crm:receivable:update'],
              ifShow: row.auditStatus === CrmAuditStatusEnum.DRAFT,
              popConfirm: {
                title: `您确定提交编号为【${row.no}】的回款审核吗？`,
                confirm: handleSubmit.bind(null, row),
              },
            },
            {
              label: '查看审批',
              type: 'primary',
              link: true,
              auth: ['crm:receivable:update'],
              onClick: handleProcessDetail.bind(null, row),
              ifShow: row.auditStatus !== CrmAuditStatusEnum.DRAFT,
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['crm:receivable:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.no]),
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
