<script lang="ts" setup>
import type { FormType } from '../data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  MesMdWorkstationToolRespVO,
  MesMdWorkstationToolSaveReqVO,
} from '#/api/mes/md/workstation/tool';

import { computed, ref, watch } from 'vue';

import { ElButton, ElDialog, ElMessage } from 'element-plus';

import { useVbenForm, z } from '#/adapter/form';
import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createWorkstationTool,
  deleteWorkstationTool,
  getWorkstationToolList,
  updateWorkstationTool,
} from '#/api/mes/md/workstation/tool';
import { getSimpleToolTypeList } from '#/api/mes/tm/tool/type';
import { $t } from '#/locales';

defineOptions({ name: 'MesMdWorkstationToolList' });

const props = withDefaults(
  defineProps<{
    formType?: FormType;
    workstationId: number;
  }>(),
  {
    formType: 'update',
  },
);

const isReadOnly = computed(() => props.formType === 'detail');
const formOpen = ref(false); // 工装夹具表单是否打开
const formLoading = ref(false);
const formData = ref<MesMdWorkstationToolRespVO>();
const list = ref<MesMdWorkstationToolRespVO[]>([]);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: { triggerFields: [''], show: () => false },
    },
    {
      fieldName: 'workstationId',
      component: 'Input',
      dependencies: { triggerFields: [''], show: () => false },
    },
    {
      fieldName: 'toolTypeId',
      label: '工具类型',
      component: 'ApiSelect',
      componentProps: {
        api: getSimpleToolTypeList,
        clearable: true,
        labelField: 'name',
        placeholder: '请选择工具类型',
        valueField: 'id',
      },
      dependencies: {
        triggerFields: ['id'],
        disabled: (values) => !!values.id,
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'quantity',
      label: '数量',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
        controlsPosition: 'right',
        min: 1,
        precision: 0,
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
    columns: [
      {
        field: 'toolTypeId',
        title: '工具类型编号',
        width: 140,
      },
      {
        field: 'toolTypeName',
        title: '工具类型名称',
        minWidth: 160,
      },
      {
        field: 'quantity',
        title: '数量',
        width: 100,
      },
      {
        field: 'remark',
        title: '备注',
        minWidth: 160,
      },
      {
        title: '操作',
        width: 130,
        fixed: 'right',
        slots: { default: 'actions' },
        visible: !isReadOnly.value,
      },
    ],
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
  } as VxeTableGridOptions<MesMdWorkstationToolRespVO>,
});

/** 刷新列表 */
async function handleRefresh() {
  gridApi.setLoading(true);
  try {
    list.value = await getWorkstationToolList(props.workstationId);
    gridApi.setGridOptions({ data: list.value });
  } finally {
    gridApi.setLoading(false);
  }
}

/** 新增或编辑工装夹具 */
async function handleForm(row?: MesMdWorkstationToolRespVO) {
  formOpen.value = true;
  formData.value = row;
  await formApi.reset();
  await formApi.setValues({
    quantity: 1,
    workstationId: props.workstationId,
    ...row,
  });
}

/** 提交工装夹具表单 */
async function submitForm() {
  // 校验表单
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  formLoading.value = true;
  try {
    const data = (await formApi.getValues()) as MesMdWorkstationToolSaveReqVO;
    // 提交请求
    await (formData.value?.id
      ? updateWorkstationTool(data)
      : createWorkstationTool(data));
    formOpen.value = false;
    ElMessage.success($t('ui.actionMessage.operationSuccess'));
    await handleRefresh();
  } finally {
    formLoading.value = false;
  }
}

/** 删除工装夹具 */
async function handleDelete(id: number) {
  // 发起删除
  await deleteWorkstationTool(id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', ['工装夹具']));
  // 刷新列表
  await handleRefresh();
}

watch(
  () => props.workstationId,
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
            label: '添加工具',
            type: 'primary',
            onClick: handleForm.bind(null, undefined),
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
              onClick: handleForm.bind(null, row),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              popConfirm: {
                title: '确认删除该工装夹具吗？',
                confirm: handleDelete.bind(null, row.id),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <ElDialog
      v-model="formOpen"
      :title="formData?.id ? '编辑工具' : '添加工具'"
      width="520px"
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
  </div>
</template>
