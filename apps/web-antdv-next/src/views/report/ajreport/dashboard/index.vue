<script lang="ts" setup>
import type { ReportAjReportApi } from '#/api/report/ajreport/report';

import { onMounted } from 'vue';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@vben/plugins/ajreport';
import { formatDateTime } from '@vben/utils';

import { Card, Empty, message, Pagination, Spin } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import {
  deleteDashboard,
  getDashboardPage,
} from '#/api/report/ajreport/dashboard';
import { $t } from '#/locales';

import ReportCard from '../components/report-card.vue';
import { useReportPage } from '../components/report-page';
import { useReportCardList } from '../components/use-card-list';
import ShareForm from '../share/modules/share-form.vue';
import { useGridFormSchema } from './data';
import CopyForm from './modules/copy-form.vue';
import Form from './modules/form.vue';

defineOptions({ name: 'ReportAjDashboard' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const [CopyFormModal, copyFormModalApi] = useVbenModal({
  connectedComponent: CopyForm,
  destroyOnClose: true,
});
const [ShareFormModal, shareFormModalApi] = useVbenModal({
  connectedComponent: ShareForm,
  destroyOnClose: true,
});

const { hasReportPage, openReportPage } = useReportPage();

const [QueryForm, queryFormApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
  },
  schema: useGridFormSchema(),
  showCollapseButton: false,
  submitButtonOptions: {
    content: $t('common.query'),
  },
  wrapperClass: 'grid-cols-1 md:grid-cols-3 lg:grid-cols-4',
  handleSubmit: async () => {
    await handleQuery();
  },
  handleReset: async () => {
    await queryFormApi.resetForm();
    await handleQuery();
  },
});

const {
  getList,
  handlePageChange,
  handleQuery,
  list,
  loading,
  pageNo,
  pageSize,
  refreshAfterDelete,
  total,
} = useReportCardList(
  // 大屏列表只查大屏类型
  (params) => getDashboardPage({ ...params, type: AJ_REPORT_TYPE.DASHBOARD }),
  () => queryFormApi.getValues(),
  8,
);

/** 创建大屏 */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 编辑大屏 */
function handleEdit(row: ReportAjReportApi.Report) {
  formModalApi.setData(row).open();
}

/** 复制大屏 */
function handleCopy(row: ReportAjReportApi.Report) {
  copyFormModalApi.setData(row).open();
}

/** 分享大屏 */
function handleShare(row: ReportAjReportApi.Report) {
  shareFormModalApi
    .setData({
      reportCode: row.code,
      reportName: row.name,
      reportType: AJ_REPORT_TYPE.DASHBOARD,
    })
    .open();
}

/** 删除大屏：后端连带删除大屏内容，并同时撤销该大屏的全部分享 */
async function handleDelete(row: ReportAjReportApi.Report) {
  await confirm(
    `是否确认删除大屏「${row.name}」？删除会同时撤销该大屏的全部分享，分享链接将无法访问。`,
  );
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    await deleteDashboard(row.id!);
    message.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    await refreshAfterDelete();
  } finally {
    hideLoading();
  }
}

/** 打开预览、设计页 */
function handleOpenPage(
  row: ReportAjReportApi.Report,
  page: 'designer' | 'viewer',
) {
  openReportPage(AJ_REPORT_TYPE.DASHBOARD, page, { reportCode: row.code });
}

onMounted(() => {
  getList();
});
</script>

<template>
  <Page>
    <FormModal @success="getList" />
    <CopyFormModal @success="getList" />
    <ShareFormModal />

    <Card :styles="{ body: { padding: '16px 16px 0' } }" class="!mb-2">
      <QueryForm />
    </Card>

    <Card :styles="{ body: { padding: '16px' } }">
      <div class="mb-4">
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['大屏']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: [AJ_PERMISSION.DASHBOARD.create],
              onClick: handleCreate,
            },
          ]"
        />
      </div>
      <Spin :spinning="loading">
        <div
          class="grid min-h-[120px] grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5"
        >
          <ReportCard
            v-for="item in list"
            :key="item.id"
            :title="item.name"
            :code="item.code"
            icon="lucide:image"
            :cover-url="item.picUrl"
          >
            {{ formatDateTime(item.updateTime) }}
            <template #actions>
              <TableAction
                :actions="[
                  {
                    label: '预览',
                    type: 'link',
                    icon: ACTION_ICON.VIEW,
                    auth: [AJ_PERMISSION.DASHBOARD.query],
                    ifShow: hasReportPage(AJ_REPORT_TYPE.DASHBOARD, 'viewer'),
                    onClick: handleOpenPage.bind(null, item, 'viewer'),
                  },
                  {
                    label: '设计',
                    type: 'link',
                    icon: ACTION_ICON.EDIT,
                    auth: [AJ_PERMISSION.DASHBOARD.design],
                    ifShow: hasReportPage(AJ_REPORT_TYPE.DASHBOARD, 'designer'),
                    onClick: handleOpenPage.bind(null, item, 'designer'),
                  },
                ]"
                :drop-down-actions="[
                  {
                    label: $t('common.edit'),
                    type: 'link',
                    auth: [AJ_PERMISSION.DASHBOARD.update],
                    onClick: handleEdit.bind(null, item),
                  },
                  {
                    label: '复制',
                    type: 'link',
                    auth: [AJ_PERMISSION.DASHBOARD.create],
                    onClick: handleCopy.bind(null, item),
                  },
                  {
                    label: '分享',
                    type: 'link',
                    auth: [AJ_PERMISSION.DASHBOARD.share],
                    onClick: handleShare.bind(null, item),
                  },
                  {
                    label: $t('common.delete'),
                    type: 'link',
                    danger: true,
                    auth: [AJ_PERMISSION.DASHBOARD.delete],
                    onClick: handleDelete.bind(null, item),
                  },
                ]"
              />
            </template>
          </ReportCard>
        </div>
        <Empty
          v-if="!loading && list.length === 0"
          description="暂无报表"
          class="py-6"
        />
      </Spin>
      <div v-if="total > 0" class="mt-4 flex justify-end">
        <Pagination
          :current="pageNo"
          :page-size="pageSize"
          :page-size-options="['8', '20', '50', '100']"
          :total="total"
          show-quick-jumper
          show-size-changer
          :show-total="(value: number) => `共 ${value} 条`"
          @change="handlePageChange"
        />
      </div>
    </Card>
  </Page>
</template>
