<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesProRouteProcessRespVO } from '#/api/mes/pro/route/process';
import type { MesProRouteProductBomRespVO } from '#/api/mes/pro/route/product-bom';

import { ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage, ElTabPane, ElTabs } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getRouteProcessListByRoute } from '#/api/mes/pro/route/process';
import {
  deleteRouteProductBom,
  getRouteProductBomList,
} from '#/api/mes/pro/route/product-bom';
import { $t } from '#/locales';

import { useRouteProductBomGridColumns } from '../data';
import BomForm from './bom-form.vue';

const props = defineProps<{
  productId: number;
  productName?: string;
  routeId: number;
}>();

const processList = ref<MesProRouteProcessRespVO[]>([]); // 工序列表（用于 Tab）
const activeProcessId = ref<number>(); // 当前选中的工序 Tab
const list = ref<MesProRouteProductBomRespVO[]>([]); // 当前工序下的 BOM 列表

const [BomFormModal, bomFormModalApi] = useVbenModal({
  connectedComponent: BomForm,
  destroyOnClose: true,
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    autoResize: true,
    border: true,
    columns: useRouteProductBomGridColumns(),
    data: list.value,
    minHeight: 200,
    pagerConfig: { enabled: false },
    rowConfig: { isHover: true, keyField: 'id' },
    showOverflow: true,
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<MesProRouteProductBomRespVO>,
});

/** 加载路线下的工序列表，用于工序 Tab */
async function loadProcessList() {
  processList.value = (await getRouteProcessListByRoute(props.routeId)) || [];
  if (processList.value.length > 0) {
    activeProcessId.value = processList.value[0]!.processId;
    await handleRefresh();
  } else {
    activeProcessId.value = undefined;
    list.value = [];
    gridApi.setGridOptions({ data: list.value });
  }
}

/** 刷新列表 */
async function handleRefresh() {
  if (!activeProcessId.value) {
    return;
  }
  gridApi.setLoading(true);
  try {
    list.value = await getRouteProductBomList({
      processId: activeProcessId.value,
      productId: props.productId,
      routeId: props.routeId,
    });
    gridApi.setGridOptions({ data: list.value });
  } finally {
    gridApi.setLoading(false);
  }
}

/** 新增 BOM */
function handleCreate() {
  if (!activeProcessId.value) {
    ElMessage.warning('请先选择工序');
    return;
  }
  bomFormModalApi
    .setData({
      processId: activeProcessId.value,
      productId: props.productId,
      routeId: props.routeId,
    })
    .open();
}

/** 编辑 BOM */
function handleEdit(row: MesProRouteProductBomRespVO) {
  bomFormModalApi
    .setData({
      id: row.id,
      processId: activeProcessId.value!,
      productId: props.productId,
      routeId: props.routeId,
    })
    .open();
}

/** 删除 BOM */
async function handleDelete(row: MesProRouteProductBomRespVO) {
  // 发起删除
  await deleteRouteProductBom(row.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', ['BOM 物料']));
  // 刷新列表
  await handleRefresh();
}

watch(
  () => [props.routeId, props.productId],
  () => {
    if (props.routeId && props.productId) {
      loadProcessList();
    }
  },
  { immediate: true },
);
</script>

<template>
  <BomFormModal @success="handleRefresh" />
  <ElTabs v-model="activeProcessId" @tab-change="handleRefresh">
    <ElTabPane
      v-for="item in processList"
      :key="item.processId"
      :label="item.processName"
      :name="item.processId"
    />
  </ElTabs>
  <div class="mb-3 flex items-center justify-start">
    <TableAction
      :actions="[
        {
          label: $t('ui.actionTitle.create', ['BOM 物料']),
          type: 'primary',
          disabled: !activeProcessId,
          onClick: handleCreate,
        },
      ]"
    />
  </div>
  <Grid class="w-full" table-title="产品 BOM">
    <template #actions="{ row }">
      <TableAction
        :actions="[
          {
            label: $t('common.edit'),
            type: 'primary',
            link: true,
            onClick: handleEdit.bind(null, row),
          },
          {
            label: $t('common.delete'),
            type: 'danger',
            link: true,
            popConfirm: {
              title: $t('ui.actionMessage.deleteConfirm', ['BOM 物料']),
              confirm: handleDelete.bind(null, row),
            },
          },
        ]"
      />
    </template>
  </Grid>
</template>
