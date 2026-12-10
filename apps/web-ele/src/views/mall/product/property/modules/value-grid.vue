<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { ProductPropertyValueRespVO } from '#/api/mall/product/property';

import { watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deletePropertyValue,
  getPropertyValuePage,
} from '#/api/mall/product/property';
import { $t } from '#/locales';

import { useValueGridColumns, useValueGridFormSchema } from '../data';
import ValueForm from './value-form.vue';

const props = defineProps({
  propertyId: {
    type: Number,
    default: undefined,
  },
});

const [ValueFormModal, valueFormModalApi] = useVbenModal({
  connectedComponent: ValueForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增属性值 */
function handleCreate() {
  valueFormModalApi.setData({ propertyId: props.propertyId }).open();
}

/** 编辑属性值 */
function handleEdit(row: ProductPropertyValueRespVO) {
  valueFormModalApi.setData(row).open();
}

/** 删除属性值 */
async function handleDelete(row: ProductPropertyValueRespVO) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.name]),
  });
  try {
    // 发起删除
    await deletePropertyValue(row.id!);
    ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.name]));
    // 刷新列表
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useValueGridFormSchema(),
  },
  gridOptions: {
    columns: useValueGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getPropertyValuePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            propertyId: props.propertyId,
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
  } as VxeTableGridOptions<ProductPropertyValueRespVO>,
});

/** 属性编号变化时，按该属性重新查询 */
watch(
  () => props.propertyId,
  async (newPropertyId) => {
    if (newPropertyId) {
      // 设置搜索表单中的 propertyId
      await gridApi.formApi.setValues({ propertyId: newPropertyId });
      await gridApi.formApi.submit();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div class="flex h-full flex-col">
    <ValueFormModal @success="handleRefresh" />

    <Grid table-title="属性值列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['属性值']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['product:property:create'],
              onClick: handleCreate,
            },
          ]"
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
              auth: ['product:property:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['product:property:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
