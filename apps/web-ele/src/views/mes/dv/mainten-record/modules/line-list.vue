<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type {
  MesDvMaintenRecordLineRespVO,
  MesDvMaintenRecordLineSaveReqVO,
} from '#/api/mes/dv/mainten-record/line';

import { computed, ref, watch } from 'vue';

import {
  DICT_TYPE,
  MesDvMaintenStatusEnum,
  MesDvSubjectTypeEnum,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { ElButton, ElDialog, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createMaintenRecordLine,
  deleteMaintenRecordLine,
  getMaintenRecordLine,
  getMaintenRecordLinePage,
  updateMaintenRecordLine,
} from '#/api/mes/dv/mainten-record/line';
import { $t } from '#/locales';
import { DvSubjectSelect } from '#/views/mes/dv/subject/components';

const props = defineProps<{ disabled?: boolean; recordId: number }>();
const formOpen = ref(false);
const formLoading = ref(false);
const lineFormType = ref<'create' | 'update'>('create');
const formTitle = computed(() =>
  lineFormType.value === 'create' ? '添加明细' : '修改明细',
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 90,
  },
  layout: 'horizontal',
  schema: [
    {
      fieldName: 'id',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'recordId',
      component: 'Input',
      dependencies: {
        triggerFields: [''],
        show: () => false,
      },
    },
    {
      fieldName: 'subjectId',
      label: '项目',
      component: DvSubjectSelect,
      componentProps: {
        type: MesDvSubjectTypeEnum.MAINTENANCE,
        placeholder: '请选择项目',
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'status',
      label: '结果',
      component: 'RadioGroup',
      componentProps: {
        options: getIntDictOptions(DICT_TYPE.MES_MAINTEN_STATUS),
      },
      rules: 'selectRequired',
    },
    {
      fieldName: 'result',
      label: '异常描述',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入异常描述',
        rows: 3,
      },
    },
    {
      fieldName: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 2,
      },
    },
  ],
  showDefaultActions: false,
});
const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: [
      { field: 'subjectName', title: '项目名称', minWidth: 150 },
      { field: 'subjectContent', title: '项目内容', minWidth: 160 },
      { field: 'subjectStandard', title: '项目标准', minWidth: 160 },
      {
        field: 'status',
        title: '结果',
        width: 120,
        cellRender: {
          name: 'CellDict',
          props: { type: DICT_TYPE.MES_MAINTEN_STATUS },
        },
      },
      { field: 'result', title: '异常描述', minWidth: 160 },
      {
        title: '操作',
        width: 130,
        fixed: 'right',
        slots: {
          default: 'actions',
        },
        visible: !props.disabled,
      },
    ],
    height: 320,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) =>
          await getMaintenRecordLinePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            recordId: props.recordId,
          }),
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
    },
  } as VxeTableGridOptions<MesDvMaintenRecordLineRespVO>,
});

/** 新增或编辑保养明细 */
async function handleForm(
  type: 'create' | 'update',
  row?: MesDvMaintenRecordLineRespVO,
) {
  const detail = row ? await getMaintenRecordLine(row.id) : undefined;
  if (row && !detail) {
    ElMessage.warning('记录不存在或已删除');
    return;
  }
  formOpen.value = true;
  lineFormType.value = type;
  await formApi.reset();
  await formApi.setValues(
    detail ?? {
      recordId: props.recordId,
      status: MesDvMaintenStatusEnum.NORMAL,
      result: '',
      remark: '',
    },
  );
}

/** 提交保养明细表单 */
async function submitForm() {
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  formLoading.value = true;
  try {
    const data = (await formApi.getValues()) as MesDvMaintenRecordLineSaveReqVO;
    await (data.id
      ? updateMaintenRecordLine(data)
      : createMaintenRecordLine(data));
    formOpen.value = false;
    ElMessage.success($t('ui.actionMessage.operationSuccess'));
    await gridApi.query();
  } finally {
    formLoading.value = false;
  }
}

/** 删除保养明细 */
async function handleDelete(id: number) {
  await deleteMaintenRecordLine(id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', ['明细']));
  await gridApi.query();
}

watch(
  () => props.recordId,
  (value) => {
    if (value) {
      gridApi.query();
    }
  },
);
</script>

<template>
  <div class="mx-4 mt-4">
    <div v-if="!disabled" class="mb-3">
      <TableAction
        :actions="[
          {
            label: '添加明细',
            type: 'primary',
            onClick: () => handleForm('create'),
          },
        ]"
      />
    </div>
    <Grid table-title="明细列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'primary',
              link: true,
              onClick: handleForm.bind(null, 'update', row),
            },
            {
              label: '删除',
              type: 'danger',
              link: true,
              popConfirm: {
                title: '确认删除该明细吗？',
                confirm: handleDelete.bind(null, row.id),
              },
            },
          ]"
        />
      </template>
    </Grid>
    <ElDialog
      v-model="formOpen"
      :title="formTitle"
      width="620px"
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
