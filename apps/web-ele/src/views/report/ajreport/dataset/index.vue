<script lang="ts" setup>
import type { UploadRequestOptions } from 'element-plus';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ReportAjDataSetApi } from '#/api/report/ajreport/dataset';

import { ref } from 'vue';

import { useAccess } from '@vben/access';
import { confirm, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { downloadFileFromBlobPart, isEmpty } from '@vben/utils';

import {
  ElButton,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElLoading,
  ElMessage,
  ElUpload,
} from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDataSet,
  deleteDataSetList,
  exportDataSet,
  getDataSetPage,
  importDataSet,
} from '#/api/report/ajreport/dataset';
import { $t } from '#/locales';

import { AJ_DATA_SET_PERMISSION } from './constants';
import { useGridColumns, useGridFormSchema } from './data';
import CopyForm from './modules/copy-form.vue';
import Form from './modules/form.vue';
import Preview from './modules/preview.vue';

defineOptions({ name: 'ReportAjDataSet' });

const { hasAccessByCodes } = useAccess();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const [PreviewModal, previewModalApi] = useVbenModal({
  connectedComponent: Preview,
  destroyOnClose: true,
});

const [CopyFormModal, copyFormModalApi] = useVbenModal({
  connectedComponent: CopyForm,
  destroyOnClose: true,
});

/** 数据集类型：新增时选择 */
const dataSetTypeOptions = getDictOptions(
  DICT_TYPE.REPORT_AJ_DATA_SET_TYPE,
  'string',
);

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 创建数据集：指定数据集类型（sql、http） */
function handleCreate(type: number | string) {
  formModalApi.setData({ type }).open();
}

/** 编辑数据集 */
function handleEdit(row: ReportAjDataSetApi.DataSet) {
  formModalApi.setData({ id: row.id }).open();
}

/** 数据预览：展示已保存的结果样例 */
function handlePreview(row: ReportAjDataSetApi.DataSet) {
  previewModalApi.setData(row).open();
}

/** 复制数据集 */
function handleCopy(row: ReportAjDataSetApi.DataSet) {
  copyFormModalApi.setData(row).open();
}

/** 删除数据集 */
async function handleDelete(row: ReportAjDataSetApi.DataSet) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    await deleteDataSet(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 批量删除数据集 */
async function handleDeleteBatch() {
  await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deletingBatch'),
  });
  try {
    await deleteDataSetList(checkedIds.value);
    checkedIds.value = [];
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 导出所选数据集的定义（含参数、转换），JSON 格式同大屏 ZIP 里的 dataset.json */
const exportLoading = ref(false);
async function handleExport() {
  exportLoading.value = true;
  try {
    const data = await exportDataSet(checkedIds.value);
    downloadFileFromBlobPart({ fileName: 'dataset.json', source: data });
  } finally {
    exportLoading.value = false;
  }
}

/** 导入数据集定义：编码已存在的跳过，其余在同一事务里新建，任一条不合法时全部不导入 */
const importLoading = ref(false);
async function handleImport(options: UploadRequestOptions) {
  importLoading.value = true;
  try {
    const data = await importDataSet(options.file);
    const tips = [`新建 ${data.createCodes.length} 个`];
    if (data.existCodes.length > 0) {
      tips.push(
        `编码已存在、跳过 ${data.existCodes.length} 个：${data.existCodes.join('、')}`,
      );
    }
    ElMessage.success(`导入完成：${tips.join('；')}`);
    handleRefresh();
  } finally {
    importLoading.value = false;
  }
}

const checkedIds = ref<number[]>([]);
function handleRowCheckboxChange({
  records,
}: {
  records: ReportAjDataSetApi.DataSet[];
}) {
  checkedIds.value = records.map((item) => item.id!);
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
          // 重新加载会清空表格勾选，但不触发 checkboxChange，这里同步清空，避免批量删除、导出带上看不见的编号
          checkedIds.value = [];
          return await getDataSetPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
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
  } as VxeTableGridOptions<ReportAjDataSetApi.DataSet>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <FormModal @success="handleRefresh" />
    <PreviewModal />
    <CopyFormModal @success="handleRefresh" />
    <Grid table-title="数据集列表">
      <template #toolbar-tools>
        <div class="flex items-center gap-2">
          <ElDropdown
            v-if="hasAccessByCodes([AJ_DATA_SET_PERMISSION.CREATE])"
            @command="handleCreate"
          >
            <ElButton type="primary">
              <IconifyIcon :icon="ACTION_ICON.ADD" class="mr-1" />
              {{ $t('ui.actionTitle.create', ['数据集']) }}
              <IconifyIcon icon="lucide:chevron-down" class="ml-1" />
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem
                  v-for="dict in dataSetTypeOptions"
                  :key="dict.value as string"
                  :command="dict.value"
                >
                  {{ dict.label }}
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
          <ElUpload
            v-if="hasAccessByCodes([AJ_DATA_SET_PERMISSION.CREATE])"
            accept=".json"
            :show-file-list="false"
            :http-request="handleImport"
          >
            <ElButton type="warning" plain :loading="importLoading">
              <IconifyIcon :icon="ACTION_ICON.UPLOAD" class="mr-1" />
              {{ $t('ui.actionTitle.import') }}
            </ElButton>
          </ElUpload>
          <TableAction
            :actions="[
              {
                label: $t('ui.actionTitle.export'),
                type: 'success',
                icon: ACTION_ICON.DOWNLOAD,
                disabled: isEmpty(checkedIds),
                loading: exportLoading,
                auth: [AJ_DATA_SET_PERMISSION.QUERY],
                onClick: handleExport,
              },
              {
                label: $t('ui.actionTitle.deleteBatch'),
                type: 'danger',
                icon: ACTION_ICON.DELETE,
                disabled: isEmpty(checkedIds),
                auth: [AJ_DATA_SET_PERMISSION.DELETE],
                onClick: handleDeleteBatch,
              },
            ]"
          />
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: [AJ_DATA_SET_PERMISSION.UPDATE],
              onClick: handleEdit.bind(null, row),
            },
          ]"
          :drop-down-actions="[
            {
              label: '数据预览',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: [AJ_DATA_SET_PERMISSION.QUERY],
              onClick: handlePreview.bind(null, row),
            },
            {
              label: '复制',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.COPY,
              auth: [AJ_DATA_SET_PERMISSION.COPY],
              onClick: handleCopy.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: [AJ_DATA_SET_PERMISSION.DELETE],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
