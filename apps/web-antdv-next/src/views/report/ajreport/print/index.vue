<script lang="ts" setup>
import type { ReportAjReportApi } from '#/api/report/ajreport/report';

import { onMounted } from 'vue';

import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { AJ_PERMISSION, AJ_REPORT_TYPE } from '@vben/plugins/ajreport';
import { formatDateTime } from '@vben/utils';

import { Card, Empty, message, Pagination, Spin } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import { deletePrint, getPrintPage } from '#/api/report/ajreport/print';
import { $t } from '#/locales';

import ReportCard from '../components/report-card.vue';
import { useReportPage } from '../components/report-page';
import { useReportCardList } from '../components/use-card-list';
import ShareForm from '../share/modules/share-form.vue';
import { useGridFormSchema } from './data';
import CopyForm from './modules/copy-form.vue';
import Form from './modules/form.vue';

/**
 * 打印模板（HiPrint 引擎）列表。本页只调用列表接口，不加载任何打印组件资源；
 * 设计器、预览打印页是隐藏路由，进入后才按需加载运行时
 */
defineOptions({ name: 'ReportAjPrint' });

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
} = useReportCardList(getPrintPage, () => queryFormApi.getValues());

/** 创建打印模板 */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 编辑打印模板 */
function handleEdit(row: ReportAjReportApi.Report) {
  formModalApi.setData({ id: row.id }).open();
}

/** 复制打印模板 */
function handleCopy(row: ReportAjReportApi.Report) {
  copyFormModalApi.setData(row).open();
}

/** 分享：打印模板的编码、类型传给分享弹窗（需 report:aj:print:share） */
function handleShare(row: ReportAjReportApi.Report) {
  shareFormModalApi
    .setData({
      reportCode: row.code,
      reportName: row.name,
      reportType: AJ_REPORT_TYPE.PRINT,
    })
    .open();
}

/** 删除打印模板 */
async function handleDelete(row: ReportAjReportApi.Report) {
  await confirm(`是否确认删除打印模板「${row.name}」？`);
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    await deletePrint(row.id!);
    message.success('删除成功');
    await refreshAfterDelete();
  } finally {
    hideLoading();
  }
}

/** 在新窗口打开设计器、预览打印页：打印模板用 id 作查询参数 */
function handleOpenPage(
  row: ReportAjReportApi.Report,
  page: 'designer' | 'viewer',
) {
  openReportPage(AJ_REPORT_TYPE.PRINT, page, { id: row.id });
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
              label: $t('ui.actionTitle.create', ['打印模板']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: [AJ_PERMISSION.PRINT.create],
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
            icon="lucide:printer"
          >
            <div
              v-if="item.description"
              class="truncate"
              :title="item.description"
            >
              {{ item.description }}
            </div>
            <div>
              版本 {{ item.version }} · {{ formatDateTime(item.updateTime) }}
            </div>
            <template #actions>
              <TableAction
                :actions="[
                  {
                    label: '预览打印',
                    type: 'link',
                    icon: ACTION_ICON.VIEW,
                    auth: [
                      AJ_PERMISSION.PRINT.query,
                      AJ_PERMISSION.PRINT.design,
                    ],
                    ifShow: hasReportPage(AJ_REPORT_TYPE.PRINT, 'viewer'),
                    onClick: handleOpenPage.bind(null, item, 'viewer'),
                  },
                  {
                    label: '设计',
                    type: 'link',
                    icon: ACTION_ICON.EDIT,
                    auth: [AJ_PERMISSION.PRINT.design],
                    ifShow: hasReportPage(AJ_REPORT_TYPE.PRINT, 'designer'),
                    onClick: handleOpenPage.bind(null, item, 'designer'),
                  },
                ]"
                :drop-down-actions="[
                  {
                    label: $t('common.edit'),
                    type: 'link',
                    auth: [AJ_PERMISSION.PRINT.update],
                    onClick: handleEdit.bind(null, item),
                  },
                  {
                    label: '复制',
                    type: 'link',
                    auth: [AJ_PERMISSION.PRINT.create],
                    onClick: handleCopy.bind(null, item),
                  },
                  {
                    label: '分享',
                    type: 'link',
                    auth: [AJ_PERMISSION.PRINT.share],
                    onClick: handleShare.bind(null, item),
                  },
                  {
                    label: $t('common.delete'),
                    type: 'link',
                    danger: true,
                    auth: [AJ_PERMISSION.PRINT.delete],
                    onClick: handleDelete.bind(null, item),
                  },
                ]"
              />
            </template>
          </ReportCard>
        </div>
        <Empty
          v-if="!loading && list.length === 0"
          description="暂无打印模板"
          class="py-6"
        />
      </Spin>
      <div v-if="total > 0" class="mt-4 flex justify-end">
        <Pagination
          :current="pageNo"
          :page-size="pageSize"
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
