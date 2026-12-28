<script lang="ts" setup>
import type { FormType } from '../data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesMdItemRespVO } from '#/api/mes/md/item';
import type {
  MesMdProductBomRespVO,
  MesMdProductBomSaveReqVO,
} from '#/api/mes/md/item/product-bom';

import { computed, ref, watch } from 'vue';

import { ElButton, ElDialog, ElMessage } from 'element-plus';

import { useVbenForm, z } from '#/adapter/form';
import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createProductBom,
  deleteProductBom,
  getProductBomListByItemId,
  updateProductBom,
} from '#/api/mes/md/item/product-bom';
import { $t } from '#/locales';

import { useProductBomGridColumns } from '../data';
import MdItemSelectDialog from './select-dialog.vue';

const props = withDefaults(
  defineProps<{
    formType?: FormType;
    itemId: number;
  }>(),
  {
    formType: 'update',
  },
);

const isReadOnly = computed(() => props.formType === 'detail');
const formOpen = ref(false); // BOM 表单是否打开
const formLoading = ref(false);
const formData = ref<MesMdProductBomRespVO>();
const list = ref<MesMdProductBomRespVO[]>([]);
const itemSelectRef = ref<InstanceType<typeof MdItemSelectDialog>>(); // 物料选择弹窗

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: { triggerFields: [''], show: () => false },
    },
    {
      fieldName: 'itemId',
      component: 'Input',
      dependencies: { triggerFields: [''], show: () => false },
    },
    {
      fieldName: 'bomItemId',
      component: 'Input',
      dependencies: { triggerFields: [''], show: () => false },
    },
    {
      fieldName: 'bomItemCode',
      label: 'BOM 物料编码',
      component: 'Input',
      componentProps: {
        disabled: true,
      },
    },
    {
      fieldName: 'bomItemName',
      label: 'BOM 物料名称',
      component: 'Input',
      componentProps: {
        disabled: true,
      },
    },
    {
      fieldName: 'bomItemSpecification',
      label: '规格型号',
      component: 'Input',
      componentProps: {
        disabled: true,
      },
    },
    {
      fieldName: 'unitMeasureName',
      label: '单位',
      component: 'Input',
      componentProps: {
        disabled: true,
      },
    },
    {
      fieldName: 'quantity',
      label: '用量比例',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        controlsPosition: 'right',
        min: 0,
        precision: 4,
        step: 0.1,
      },
      rules: z.number().default(1),
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 3,
      },
    },
  ],
  showDefaultActions: false,
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    autoResize: true,
    border: true,
    columns: useProductBomGridColumns(isReadOnly.value),
    data: list.value,
    minHeight: 240,
    pagerConfig: {
      enabled: false,
    },
    rowConfig: {
      isHover: true,
      keyField: 'id',
    },
    showOverflow: true,
    toolbarConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<MesMdProductBomRespVO>,
});

/** 刷新列表 */
async function handleRefresh() {
  gridApi.setLoading(true);
  try {
    list.value = await getProductBomListByItemId(props.itemId);
    gridApi.setGridOptions({ data: list.value });
  } finally {
    gridApi.setLoading(false);
  }
}

/** 打开 BOM 物料选择弹窗 */
function handleAdd() {
  itemSelectRef.value?.open(undefined, { multiple: true });
}

/** 添加选中的 BOM 物料 */
async function handleItemSelected(rows: MesMdItemRespVO[]) {
  if (rows.length === 0) {
    return;
  }
  for (const item of rows) {
    await createProductBom({
      bomItemId: item.id,
      itemId: props.itemId,
      quantity: 1,
    });
  }
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await handleRefresh();
}

/** 编辑 BOM */
async function handleForm(row: MesMdProductBomRespVO) {
  formOpen.value = true;
  formData.value = row;
  await formApi.reset();
  await formApi.setValues({
    ...row,
    itemId: props.itemId,
  });
}

/** 提交 BOM 表单 */
async function submitForm() {
  // 校验表单
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  formLoading.value = true;
  try {
    const data = (await formApi.getValues()) as MesMdProductBomSaveReqVO;
    // 提交请求
    await (formData.value?.id
      ? updateProductBom(data)
      : createProductBom(data));
    formOpen.value = false;
    ElMessage.success($t('ui.actionMessage.operationSuccess'));
    await handleRefresh();
  } finally {
    formLoading.value = false;
  }
}

/** 删除 BOM 物料 */
async function handleDelete(id: number) {
  // 发起删除
  await deleteProductBom(id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', ['BOM']));
  // 刷新列表
  await handleRefresh();
}

watch(
  () => props.itemId,
  (value) => {
    if (value) {
      handleRefresh();
    }
  },
  { immediate: true },
);
</script>

<template>
  <div>
    <div v-if="!isReadOnly" class="mb-3 flex items-center justify-start">
      <TableAction
        :actions="[
          {
            label: '添加 BOM 物料',
            type: 'primary',
            auth: ['mes:md-item:create'],
            onClick: handleAdd,
          },
        ]"
      />
    </div>
    <Grid class="w-full">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              auth: ['mes:md-item:update'],
              onClick: handleForm.bind(null, row),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              auth: ['mes:md-item:delete'],
              popConfirm: {
                title: '确认删除该 BOM 吗？',
                confirm: handleDelete.bind(null, row.id),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <ElDialog
      v-model="formOpen"
      title="编辑 BOM"
      width="600px"
      :append-to-body="true"
    >
      <Form class="mx-4" />
      <template #footer>
        <ElButton @click="formOpen = false">取消</ElButton>
        <ElButton type="primary" :loading="formLoading" @click="submitForm">
          确定
        </ElButton>
      </template>
    </ElDialog>

    <MdItemSelectDialog ref="itemSelectRef" @selected="handleItemSelected" />
  </div>
</template>
