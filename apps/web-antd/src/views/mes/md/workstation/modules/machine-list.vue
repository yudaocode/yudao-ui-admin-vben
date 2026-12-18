<script lang="ts" setup>
import type { FormType } from '../data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  MesMdWorkstationMachineRespVO,
  MesMdWorkstationMachineSaveReqVO,
} from '#/api/mes/md/workstation/machine';

import { computed, ref, watch } from 'vue';

import { message, Modal } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleMachineryList } from '#/api/mes/dv/machinery';
import {
  createWorkstationMachine,
  deleteWorkstationMachine,
  getWorkstationMachineList,
} from '#/api/mes/md/workstation/machine';
import { $t } from '#/locales';

defineOptions({ name: 'MesMdWorkstationMachineList' });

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
const formOpen = ref(false); // 设备资源表单是否打开
const formLoading = ref(false);
const list = ref<MesMdWorkstationMachineRespVO[]>([]);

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
      fieldName: 'workstationId',
      component: 'Input',
      dependencies: { triggerFields: [''], show: () => false },
    },
    {
      fieldName: 'machineryId',
      label: '设备',
      component: 'ApiSelect',
      componentProps: {
        allowClear: true,
        api: getSimpleMachineryList,
        labelField: 'name',
        placeholder: '请选择设备',
        valueField: 'id',
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'quantity',
      label: '数量',
      component: 'InputNumber',
      componentProps: {
        class: '!w-full',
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
        field: 'machineryCode',
        title: '设备编码',
        width: 140,
      },
      {
        field: 'machineryName',
        title: '设备名称',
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
        width: 90,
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
  } as VxeTableGridOptions<MesMdWorkstationMachineRespVO>,
});

/** 刷新列表 */
async function handleRefresh() {
  gridApi.setLoading(true);
  try {
    list.value = await getWorkstationMachineList(props.workstationId);
    gridApi.setGridOptions({ data: list.value });
  } finally {
    gridApi.setLoading(false);
  }
}

/** 新增设备资源 */
async function handleForm() {
  formOpen.value = true;
  await formApi.reset();
  await formApi.setValues({
    quantity: 1,
    workstationId: props.workstationId,
  });
}

/** 提交设备资源表单 */
async function submitForm() {
  // 校验表单
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  formLoading.value = true;
  try {
    const data =
      (await formApi.getValues()) as MesMdWorkstationMachineSaveReqVO;
    // 提交请求
    await createWorkstationMachine(data);
    formOpen.value = false;
    message.success($t('ui.actionMessage.operationSuccess'));
    await handleRefresh();
  } finally {
    formLoading.value = false;
  }
}

/** 删除设备资源 */
async function handleDelete(id: number) {
  // 发起删除
  await deleteWorkstationMachine(id);
  message.success($t('ui.actionMessage.deleteSuccess', ['设备资源']));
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
            label: '添加设备',
            type: 'primary',
            onClick: handleForm,
          },
        ]"
      />
    </div>
    <Grid class="w-full">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '删除',
              type: 'link',
              danger: true,
              popConfirm: {
                title: '确认删除该设备资源吗？',
                confirm: handleDelete.bind(null, row.id),
              },
            },
          ]"
        />
      </template>
    </Grid>

    <Modal
      v-model:open="formOpen"
      title="添加设备"
      width="520px"
      :confirm-loading="formLoading"
      @ok="submitForm"
    >
      <Form class="mx-4" />
    </Modal>
  </div>
</template>
