<!-- 库位列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmWarehouseAreaRespVO } from '#/api/mes/wm/warehouse/area';

import { ref } from 'vue';
import { useRoute } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { BarcodeBizTypeEnum } from '@vben/constants';
import { isPositiveId, parseId } from '@vben/utils';

import { ElAlert, ElButton, ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteWarehouseArea,
  getWarehouseAreaPage,
} from '#/api/mes/wm/warehouse/area';
import { getWarehouseLocation } from '#/api/mes/wm/warehouse/location';
import { $t } from '#/locales';

import { BarcodeDetail } from '../../barcode/components';
import { WmWarehouseAreaForm as Form } from './components';
import { useGridColumns, useGridFormSchema } from './data';

const route = useRoute();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>();

const currentLocation = ref<{
  id: number;
  name: string;
  warehouseId: number;
  warehouseName: string;
}>(
  (() => {
    const id = parseId(route.query.locationId);
    return isPositiveId(id)
      ? { id, name: '', warehouseId: 0, warehouseName: '' }
      : { id: 0, name: '', warehouseId: 0, warehouseName: '' };
  })(),
); // 当前库区上下文（同步从 URL 解析，确保首次查询带得上 locationId）

/** 异步加载库区/仓库名称（不阻塞列表查询） */
async function loadLocationName() {
  if (!currentLocation.value.id) {
    return;
  }
  try {
    const location = await getWarehouseLocation(currentLocation.value.id);
    currentLocation.value.name = location.name || '';
    currentLocation.value.warehouseId = location.warehouseId || 0;
    currentLocation.value.warehouseName = location.warehouseName || '';
  } catch {
    // 忽略上级名称加载异常，不影响列表查询
  }
}
loadLocationName();

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增库位 */
function handleCreate() {
  formModalApi
    .setData({
      formType: 'create',
      locationId: currentLocation.value.id || undefined,
      warehouseId: currentLocation.value.warehouseId || undefined,
    })
    .open();
}

/** 查看库位详情 */
function handleDetail(row: MesWmWarehouseAreaRespVO) {
  formModalApi.setData({ formType: 'detail', id: row.id }).open();
}

/** 编辑库位 */
function handleEdit(row: MesWmWarehouseAreaRespVO) {
  formModalApi.setData({ formType: 'update', id: row.id }).open();
}

/** 删除库位 */
async function handleDelete(row: MesWmWarehouseAreaRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deleteWarehouseArea(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 查看库位条码 */
function handleBarcode(row: MesWmWarehouseAreaRespVO) {
  barcodeDetailRef.value?.openByBusiness(
    row.id,
    BarcodeBizTypeEnum.AREA,
    row.code,
    row.name,
  );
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
          return await getWarehouseAreaPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            locationId: currentLocation.value.id || undefined,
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
  } as VxeTableGridOptions<MesWmWarehouseAreaRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【仓库】仓库与库区库位、条码赋码、SN码"
        url="https://doc.iocoder.cn/mes/wm/warehouse-setup/"
      />
    </template>

    <BarcodeDetail ref="barcodeDetailRef" />

    <ElAlert
      v-if="currentLocation.id"
      class="mb-3"
      :closable="false"
      show-icon
      :title="`当前仓库/库区：${currentLocation.warehouseName || currentLocation.warehouseId ? `${currentLocation.warehouseName || `#${currentLocation.warehouseId}`} / ` : ''}${currentLocation.name || `#${currentLocation.id}`}`"
      type="info"
    />

    <Grid table-title="库位列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['库位']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:wm-warehouse:create'],
              onClick: handleCreate,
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
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['mes:wm-warehouse:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-warehouse:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '条码',
              type: 'primary',
              link: true,
              auth: ['mes:wm-warehouse:query'],
              onClick: handleBarcode.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <FormModal @success="handleRefresh" />
  </Page>
</template>
