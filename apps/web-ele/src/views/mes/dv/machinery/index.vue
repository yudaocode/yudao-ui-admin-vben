<!-- 设备台账列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesDvMachineryRespVO } from '#/api/mes/dv/machinery';
import type { MesDvMachineryTypeRespVO } from '#/api/mes/dv/machinery/type';

import { ref } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { BarcodeBizTypeEnum } from '@vben/constants';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteMachinery,
  exportMachinery,
  getMachineryPage,
} from '#/api/mes/dv/machinery';
import { $t } from '#/locales';
import { MachineryTypeTree } from '#/views/mes/dv/machinery/type/components';
import { BarcodeDetail } from '#/views/mes/wm/barcode/components';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';
import ImportForm from './modules/import-form.vue';

const machineryTypeTreeRef = ref<InstanceType<typeof MachineryTypeTree>>();
const selectedMachineryTypeId = ref<number>(); // 选中设备类型编号

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const [ImportModal, importModalApi] = useVbenModal({
  connectedComponent: ImportForm,
  destroyOnClose: true,
});

const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>();

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 按设备类型筛选 */
function handleTypeNodeClick(row: MesDvMachineryTypeRespVO | undefined) {
  selectedMachineryTypeId.value = row?.id;
  handleRefresh();
}

/** 新增设备 */
function handleCreate() {
  formModalApi.setData({ formType: 'create' }).open();
}

/** 查看设备详情 */
function handleDetail(row: MesDvMachineryRespVO) {
  formModalApi.setData({ id: row.id, formType: 'detail' }).open();
}

/** 编辑设备 */
function handleEdit(row: MesDvMachineryRespVO) {
  formModalApi.setData({ id: row.id, formType: 'update' }).open();
}

/** 删除设备 */
async function handleDelete(row: MesDvMachineryRespVO) {
  const hideLoading = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteMachinery(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading.close();
  }
}

/** 导入设备 */
function handleImport() {
  importModalApi.open();
}

/** 导出设备 */
async function handleExport() {
  const data = await exportMachinery({
    ...(await gridApi.formApi.getValues()),
    machineryTypeId: selectedMachineryTypeId.value,
  });
  downloadFileFromBlobPart({ fileName: '设备台账.xls', source: data });
}

/** 查看设备条码 */
function handleBarcode(row: MesDvMachineryRespVO) {
  barcodeDetailRef.value?.openByBusiness(row.id, BarcodeBizTypeEnum.MACHINERY);
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    handleReset: async () => {
      await gridApi.formApi.reset();
      selectedMachineryTypeId.value = undefined;
      machineryTypeTreeRef.value?.reset(false);
      await gridApi.formApi.submit();
    },
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          await getMachineryPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
            machineryTypeId: selectedMachineryTypeId.value,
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
  } as VxeTableGridOptions<MesDvMachineryRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【设备】设备类型、设备台账"
        url="https://doc.iocoder.cn/mes/dv/device/"
      />
    </template>

    <div class="flex h-full w-full">
      <div class="mr-4 h-full w-1/6">
        <MachineryTypeTree
          ref="machineryTypeTreeRef"
          @node-click="handleTypeNodeClick"
        />
      </div>
      <div class="w-5/6">
        <Grid table-title="设备台账列表">
          <template #toolbar-tools>
            <TableAction
              :actions="[
                {
                  label: $t('ui.actionTitle.create', ['设备']),
                  type: 'primary',
                  icon: ACTION_ICON.ADD,
                  auth: ['mes:dv-machinery:create'],
                  onClick: handleCreate,
                },
                {
                  label: $t('ui.actionTitle.import'),
                  type: 'primary',
                  icon: ACTION_ICON.UPLOAD,
                  auth: ['mes:dv-machinery:import'],
                  onClick: handleImport,
                },
                {
                  label: $t('ui.actionTitle.export'),
                  type: 'primary',
                  icon: ACTION_ICON.DOWNLOAD,
                  auth: ['mes:dv-machinery:export'],
                  onClick: handleExport,
                },
              ]"
            />
          </template>
          <template #code="{ row }">
            <ElButton link type="primary" @click="handleDetail(row)">
              {{ row.code }}
            </ElButton>
          </template>
          <template #actions="{ row }">
            <TableAction
              :actions="[
                {
                  label: '条码',
                  onClick: handleBarcode.bind(null, row),
                  auth: ['mes:dv-machinery:query'],
                },
                {
                  label: $t('common.edit'),
                  type: 'primary',
                  link: true,
                  icon: ACTION_ICON.EDIT,
                  auth: ['mes:dv-machinery:update'],
                  onClick: handleEdit.bind(null, row),
                },
                {
                  label: $t('common.delete'),
                  type: 'danger',
                  link: true,
                  icon: ACTION_ICON.DELETE,
                  auth: ['mes:dv-machinery:delete'],
                  popConfirm: {
                    title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                    confirm: handleDelete.bind(null, row),
                  },
                },
                {
                  label: $t('common.detail'),
                  type: 'primary',
                  link: true,
                  icon: ACTION_ICON.VIEW,
                  auth: ['mes:dv-machinery:query'],
                  onClick: handleDetail.bind(null, row),
                },
              ]"
            />
          </template>
        </Grid>
      </div>
    </div>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
    <!-- 导入弹窗 -->
    <ImportModal @success="handleRefresh" />
    <!-- 条码详情弹窗 -->
    <BarcodeDetail ref="barcodeDetailRef" />
  </Page>
</template>
