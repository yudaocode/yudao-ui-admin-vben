<!-- 转移单行列表 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmTransferDetailRespVO } from '#/api/mes/wm/transfer/detail';
import type { MesWmTransferLineRespVO } from '#/api/mes/wm/transfer/line';

import { computed, reactive } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getTransferDetailListByLineId } from '#/api/mes/wm/transfer/detail';
import {
  deleteTransferLine,
  getTransferLineList,
} from '#/api/mes/wm/transfer/line';
import { $t } from '#/locales';
import { PrinterLabel } from '#/views/mes/wm/barcode/components';

import { useLineGridColumns } from '../data';
import DetailForm from './detail-form.vue';
import DetailList from './detail-list.vue';
import LineForm from './line-form.vue';

const props = defineProps<{
  formType: FormType;
  transferId: number;
}>();

const isEditable = computed(() =>
  ['create', 'update'].includes(props.formType),
); // 是否可编辑调拨物料行
const isStock = computed(() => props.formType === 'stock'); // 是否为上架模式
const detailMap = reactive<Record<number, MesWmTransferDetailRespVO[]>>({}); // 已展开行的调拨明细缓存

const [LineFormModal, lineFormModalApi] = useVbenModal({
  connectedComponent: LineForm,
  destroyOnClose: true,
});

const [DetailFormModal, detailFormModalApi] = useVbenModal({
  connectedComponent: DetailForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  for (const id of Object.keys(detailMap)) {
    Reflect.deleteProperty(detailMap, id);
  }
  gridApi.query();
}

/** 添加调拨物料 */
function handleCreate() {
  lineFormModalApi.setData({ transferId: props.transferId }).open();
}

/** 编辑调拨物料 */
function handleEdit(row: MesWmTransferLineRespVO) {
  lineFormModalApi.setData({ id: row.id, transferId: props.transferId }).open();
}

/** 删除调拨物料 */
async function handleDelete(row: MesWmTransferLineRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.itemName]),
  });
  try {
    // 发起删除
    await deleteTransferLine(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.itemName]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 上架：直接打开明细新增表单 */
function handleStock(row: MesWmTransferLineRespVO) {
  openDetailForm(row.id!, row.itemId);
}

/** 打开调拨明细表单 */
function openDetailForm(lineId: number, itemId?: number, detailId?: number) {
  detailFormModalApi
    .setData({ detailId, itemId, lineId, transferId: props.transferId })
    .open();
}

/** 获取已展开行的调拨明细 */
function getExpandedDetails(row: MesWmTransferLineRespVO) {
  return detailMap[row.id!] || [];
}

/** 加载指定行的调拨明细 */
async function loadLineDetails(lineId: number) {
  detailMap[lineId] = await getTransferDetailListByLineId(lineId);
}

/** 展开行时懒加载调拨明细 */
async function handleExpandChange(
  row: MesWmTransferLineRespVO,
  expanded: boolean,
) {
  if (!expanded) {
    return;
  }
  await loadLineDetails(row.id!);
}

/** 明细表单提交成功后，刷新对应行已展开的明细 */
async function handleDetailSuccess(lineId: number) {
  await loadLineDetails(lineId);
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useLineGridColumns(isEditable.value, isStock.value),
    expandConfig: {
      padding: true,
    },
    height: 400,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async () => {
          if (!props.transferId) {
            return [];
          }
          return await getTransferLineList(props.transferId);
        },
      },
    },
    pagerConfig: {
      enabled: false,
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
    },
  } as VxeTableGridOptions<MesWmTransferLineRespVO>,
  gridEvents: {
    toggleRowExpand: ({
      expanded,
      row,
    }: {
      expanded: boolean;
      row: MesWmTransferLineRespVO;
    }) => {
      handleExpandChange(row, expanded);
    },
  },
});
</script>

<template>
  <div>
    <LineFormModal @success="handleRefresh" />
    <DetailFormModal @success="handleDetailSuccess" />
    <Grid table-title="物料信息">
      <template v-if="isEditable" #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '添加调拨物料',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #detail="{ row }">
        <DetailList
          :details="getExpandedDetails(row)"
          :form-type="formType"
          @edit="(detailId) => openDetailForm(row.id!, row.itemId, detailId)"
          @refresh="loadLineDetails(row.id!)"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              ifShow: isEditable,
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              ifShow: isEditable,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.itemName]),
                confirm: handleDelete.bind(null, row),
              },
            },
            {
              label: '上架',
              type: 'primary',
              link: true,
              ifShow: isStock,
              onClick: handleStock.bind(null, row),
            },
          ]"
        />
        <PrinterLabel
          v-if="isStock"
          :biz-code="row.batchCode"
          :biz-id="row.batchId"
          biz-type="BATCH"
        />
      </template>
    </Grid>
  </div>
</template>
