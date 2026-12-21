<!-- 数据报表（Excel、Word、PDF）列表页：基本信息、可见范围的增删改，设计、预览在新窗口打开 -->
<script lang="ts" setup>
import type { AjReportRespVO } from '#/api/report/ajreport/report';

import { computed, onMounted, ref, watch } from 'vue';

import { useAccess } from '@vben/access';
import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { AJ_PERMISSION, getReportPermission } from '@vben/plugins/ajreport';

import {
  ElCard,
  ElCheckbox,
  ElEmpty,
  ElLoading,
  ElMessage,
  ElPagination,
} from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { ACTION_ICON, TableAction } from '#/adapter/vxe-table';
import {
  deleteDocument,
  deleteDocumentList,
  getDocumentPage,
} from '#/api/report/ajreport/document';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';

import { ReportCard } from '../components';
import { useReportPage } from '../components/report-page';
import { useReportCardList } from '../components/use-card-list';
import { ShareForm } from '../share/components';
import { DOCUMENT_TYPE_ICONS, useGridFormSchema } from './data';
import CopyForm from './modules/copy-form.vue';
import Form from './modules/form.vue';

defineOptions({ name: 'ReportAjDocument' });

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

const { hasAccessByCodes } = useAccess();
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
    content: $t('common.search'),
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
  handlePageChange,
  handleQuery,
  handleRefresh,
  list,
  loading,
  pageNo,
  pageSize,
  refreshAfterDelete,
  total,
} = useReportCardList(getDocumentPage, () => queryFormApi.getValues());

const canDelete = computed(() =>
  hasAccessByCodes([AJ_PERMISSION.DOCUMENT.delete]),
); // 勾选（批量删除）：有删除权限时才有勾选；只保留还在当前页的勾选
const checkedIds = ref<number[]>([]); // 勾选的报表编号，只含当前页的
const allChecked = computed(
  () =>
    list.value.length > 0 &&
    list.value.every((row) => checkedIds.value.includes(row.id!)),
);
watch(list, (rows) => {
  // 翻页、筛选、删除之后，看不见的报表不会留在批量删除里
  checkedIds.value = checkedIds.value.filter((id) =>
    rows.some((row) => row.id === id),
  );
});

/** 勾选或取消勾选报表 */
function handleCheck(id: number, checked: boolean) {
  checkedIds.value = checked
    ? [...checkedIds.value, id]
    : checkedIds.value.filter((item) => item !== id);
}

/** 全选或取消全选 */
function handleCheckAll(checked: boolean) {
  checkedIds.value = checked ? list.value.map((row) => row.id!) : [];
}

/** 新增或编辑报表 */
function handleForm(row?: AjReportRespVO) {
  formModalApi.setData(row ?? null).open();
}

/** 复制报表 */
function handleCopy(row: AjReportRespVO) {
  copyFormModalApi.setData(row).open();
}

/** 分享报表 */
function handleShare(row: AjReportRespVO) {
  shareFormModalApi
    .setData({
      reportCode: row.code,
      reportName: row.name,
      reportType: row.type,
    })
    .open();
}

const DELETE_CONFIRM =
  '删除报表会同时删除报表内容，并同时撤销该报表的全部分享，是否确认删除？';

/** 删除报表：后端会连带删除报表内容，并同时撤销该报表的全部分享 */
async function handleDelete(row: AjReportRespVO) {
  try {
    await confirm(DELETE_CONFIRM);
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteDocument(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    await refreshAfterDelete();
  } finally {
    loadingInstance.close();
  }
}

/** 批量删除报表 */
async function handleDeleteBatch() {
  try {
    await confirm(DELETE_CONFIRM);
  } catch {
    return;
  }
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deletingBatch'),
  });
  try {
    const count = checkedIds.value.length;
    await deleteDocumentList(checkedIds.value);
    checkedIds.value = [];
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    await refreshAfterDelete(count);
  } finally {
    loadingInstance.close();
  }
}

/** 打开预览、设计页 */
function handleOpenPage(row: AjReportRespVO, page: 'designer' | 'viewer') {
  openReportPage(row.type, page, { reportCode: row.code });
}

/** 初始化 */
onMounted(() => {
  handleRefresh();
});
</script>

<template>
  <Page>
    <FormModal @success="handleRefresh" />
    <CopyFormModal @success="handleRefresh" />
    <ShareFormModal />

    <ElCard
      :body-style="{ padding: '16px 16px 0' }"
      shadow="never"
      class="!mb-2"
    >
      <QueryForm />
    </ElCard>

    <ElCard :body-style="{ padding: '16px' }" shadow="never">
      <div class="mb-4 flex items-center gap-4">
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['报表']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: [AJ_PERMISSION.DOCUMENT.create],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'danger',
              icon: ACTION_ICON.DELETE,
              disabled: checkedIds.length === 0,
              auth: [AJ_PERMISSION.DOCUMENT.delete],
              onClick: handleDeleteBatch,
            },
          ]"
        />
        <!-- 全选当前页：有删除权限时才有勾选 -->
        <div v-if="canDelete && list.length > 0">
          <ElCheckbox
            :model-value="allChecked"
            :indeterminate="checkedIds.length > 0 && !allChecked"
            @change="(value) => handleCheckAll(!!value)"
          >
            全选当前页
          </ElCheckbox>
          <span
            v-if="checkedIds.length > 0"
            class="text-muted-foreground ml-2 text-xs"
          >
            已选 {{ checkedIds.length }} 项
          </span>
        </div>
      </div>
      <div v-loading="loading">
        <div
          class="grid min-h-[120px] grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-5"
        >
          <ReportCard
            v-for="item in list"
            :key="item.id"
            :title="item.name"
            :code="item.code"
            :icon="DOCUMENT_TYPE_ICONS[item.type] || 'lucide:file'"
            :cover-url="item.picUrl"
            :checkable="canDelete"
            :checked="checkedIds.includes(item.id!)"
            @update:checked="(value: boolean) => handleCheck(item.id!, value)"
          >
            <template #tags>
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
            </template>
            <div v-if="item.author" class="truncate" :title="item.author">
              制作人：{{ item.author }}
            </div>
            <div
              v-if="item.description"
              class="truncate"
              :title="item.description"
            >
              {{ item.description }}
            </div>
            <template #actions>
              <TableAction
                :actions="[
                  {
                    label: '预览',
                    type: 'primary',
                    link: true,
                    icon: ACTION_ICON.VIEW,
                    auth: [getReportPermission(item.type, 'query')],
                    ifShow: hasReportPage(item.type, 'viewer'),
                    onClick: handleOpenPage.bind(null, item, 'viewer'),
                  },
                  {
                    label: '设计',
                    type: 'primary',
                    link: true,
                    icon: ACTION_ICON.EDIT,
                    auth: [getReportPermission(item.type, 'design')],
                    ifShow: hasReportPage(item.type, 'designer'),
                    onClick: handleOpenPage.bind(null, item, 'designer'),
                  },
                ]"
                :drop-down-actions="[
                  {
                    label: $t('common.edit'),
                    type: 'primary',
                    link: true,
                    auth: [AJ_PERMISSION.DOCUMENT.update],
                    onClick: handleForm.bind(null, item),
                  },
                  {
                    label: '复制',
                    type: 'primary',
                    link: true,
                    auth: [AJ_PERMISSION.DOCUMENT.create],
                    onClick: handleCopy.bind(null, item),
                  },
                  {
                    label: '分享',
                    type: 'primary',
                    link: true,
                    auth: [getReportPermission(item.type, 'share')],
                    onClick: handleShare.bind(null, item),
                  },
                  {
                    label: $t('common.delete'),
                    type: 'danger',
                    link: true,
                    auth: [AJ_PERMISSION.DOCUMENT.delete],
                    onClick: handleDelete.bind(null, item),
                  },
                ]"
              />
            </template>
          </ReportCard>
        </div>
        <ElEmpty
          v-if="!loading && list.length === 0"
          description="暂无报表"
          class="py-6"
        />
      </div>
      <div v-if="total > 0" class="mt-4 flex justify-end">
        <ElPagination
          :current-page="pageNo"
          :page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          background
          layout="total, sizes, prev, pager, next, jumper"
          @current-change="(page: number) => handlePageChange(page, pageSize)"
          @size-change="(size: number) => handlePageChange(1, size)"
        />
      </div>
    </ElCard>
  </Page>
</template>
