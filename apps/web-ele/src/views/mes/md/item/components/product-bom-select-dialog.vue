<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesMdProductBomRespVO } from '#/api/mes/md/item/product-bom';

import { nextTick, ref } from 'vue';

import { ElButton, ElDialog, ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getProductBomListByItemId } from '#/api/mes/md/item/product-bom';

import { useProductBomGridColumns } from '../data';

defineOptions({ name: 'MdProductBomSelectDialog' });

const emit = defineEmits<{
  selected: [row: MesMdProductBomRespVO];
}>();

const open = ref(false);
const list = ref<MesMdProductBomRespVO[]>([]); // BOM 子物料列表
const selectedRow = ref<MesMdProductBomRespVO>(); // 当前选中的 BOM 行

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: [
      { type: 'radio', width: 55, align: 'center' },
      ...(useProductBomGridColumns(true) || []),
    ],
    data: list.value,
    height: 500,
    keepSource: true,
    pagerConfig: {
      enabled: false,
    },
    radioConfig: {
      highlight: true,
      trigger: 'row',
    },
    rowConfig: {
      keyField: 'bomItemId',
      isHover: true,
    },
    showOverflow: true,
    toolbarConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<MesMdProductBomRespVO>,
  gridEvents: {
    cellDblclick: ({ row }: { row: MesMdProductBomRespVO }) => {
      selectedRow.value = row;
      gridApi.grid.setRadioRow(row);
      handleConfirm();
    },
    radioChange: ({ row }: { row: MesMdProductBomRespVO }) => {
      selectedRow.value = row;
    },
  },
});

/** 打开 BOM 物料选择弹窗 */
async function openModal(itemId: number, selectedBomItemId?: number) {
  open.value = true;
  selectedRow.value = undefined;
  gridApi.setLoading(true);
  try {
    list.value = await getProductBomListByItemId(itemId);
    gridApi.setGridOptions({ data: list.value });
    await nextTick();
    if (selectedBomItemId !== null) {
      const match = list.value.find(
        (row) => row.bomItemId === selectedBomItemId,
      );
      if (match) {
        selectedRow.value = match;
        gridApi.grid.setRadioRow(match);
      }
    }
  } finally {
    gridApi.setLoading(false);
  }
}

/** 关闭 BOM 物料选择弹窗 */
async function closeModal() {
  open.value = false;
  selectedRow.value = undefined;
  await gridApi.grid.clearRadioRow();
}

/** 确认选择 BOM 物料 */
function handleConfirm() {
  if (!selectedRow.value) {
    ElMessage.warning('请选择一条数据');
    return;
  }
  emit('selected', selectedRow.value);
  open.value = false;
}

/** 供父组件打开选择器 */
defineExpose({ open: openModal });
</script>

<template>
  <ElDialog
    v-model="open"
    title="产品 BOM 物料选择"
    width="800px"
    :append-to-body="true"
    destroy-on-close
    @close="closeModal"
  >
    <Grid table-title="BOM 子物料列表" />
    <template #footer>
      <ElButton @click="closeModal">取消</ElButton>
      <ElButton type="primary" @click="handleConfirm">确定</ElButton>
    </template>
  </ElDialog>
</template>
