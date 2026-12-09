<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { DictDataRespVO } from '#/api/system/dict/data';

import { ref, watch } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { refreshDicts } from '@vben/hooks';
import { downloadFileFromBlobPart, isEmpty } from '@vben/utils';

import { ElLoading, ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteDictData,
  deleteDictDataList,
  exportDictData,
  getDictDataPage,
} from '#/api/system/dict/data';
import { $t } from '#/locales';

import { useDataGridColumns, useDataGridFormSchema } from '../data';
import DataForm from './data-form.vue';

const props = defineProps<{
  dictType?: string; // 当前选中的字典类型
}>();

const [DataFormModal, dataFormModalApi] = useVbenModal({
  connectedComponent: DataForm,
  destroyOnClose: true,
});
const checkedIds = ref<number[]>([]);

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 字典数据变更后刷新列表和字典缓存 */
function handleChanged() {
  handleRefresh();
  // 后端已保存成功：同一上下文刷新，加载期间保留当前缓存，供重建的表单 schema 同步取到选项；
  // 刷新失败只记录日志并保留缓存，不影响本次操作结果
  void refreshDicts({ preserveCache: true });
}

/** 新增或编辑字典数据 */
function handleForm(id?: number) {
  dataFormModalApi.setData({ id, dictType: props.dictType }).open();
}

/** 删除字典数据 */
async function handleDelete(row: DictDataRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.label]),
  });
  try {
    // 发起删除
    await deleteDictData(row.id);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.label]));
    // 刷新列表和字典缓存
    handleChanged();
  } finally {
    loadingInstance.close();
  }
}

/** 批量删除字典数据 */
async function handleDeleteBatch() {
  await confirm($t('ui.actionMessage.deleteBatchConfirm'));
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deletingBatch'),
  });
  try {
    // 发起批量删除
    await deleteDictDataList(checkedIds.value);
    checkedIds.value = [];
    ElMessage.success($t('ui.actionMessage.deleteSuccess'));
    // 刷新列表和字典缓存
    handleChanged();
  } finally {
    loadingInstance.close();
  }
}

/** 记录勾选的字典数据编号 */
function handleRowCheckboxChange({ records }: { records: DictDataRespVO[] }) {
  checkedIds.value = records.map((item) => item.id);
}

/** 导出字典数据 */
async function handleExport() {
  const data = await exportDictData({
    ...(await gridApi.formApi.getValues()),
    dictType: props.dictType,
  });
  downloadFileFromBlobPart({ fileName: '字典数据.xls', source: data });
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useDataGridFormSchema(),
  },
  gridOptions: {
    columns: useDataGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getDictDataPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            dictType: props.dictType,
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
  } as VxeTableGridOptions<DictDataRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});

/** 切换字典类型后重新查询 */
watch(
  () => props.dictType,
  () => {
    if (props.dictType) {
      handleRefresh();
    }
  },
);
</script>

<template>
  <div class="flex h-full flex-col">
    <Grid table-title="字典数据列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['字典数据']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['system:dict:create'],
              onClick: () => handleForm(),
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['system:dict:export'],
              onClick: handleExport,
            },
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'danger',
              icon: ACTION_ICON.DELETE,
              disabled: isEmpty(checkedIds),
              auth: ['system:dict:delete'],
              onClick: handleDeleteBatch,
            },
          ]"
        />
      </template>
      <template #colorType="{ row }">
        <ElTag :color="row.colorType">{{ row.colorType }}</ElTag>
      </template>
      <template #cssClass="{ row }">
        <ElTag :color="row.cssClass">{{ row.cssClass }}</ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['system:dict:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['system:dict:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.label]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <DataFormModal @success="handleChanged" />
  </div>
</template>
