<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmEmployeeRespVO } from '#/api/hrm/employee';

import { nextTick, ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { handleTree } from '@vben/utils';

import {
  ElButton,
  ElDialog,
  ElMessage,
  ElRadio,
  ElRadioGroup,
} from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getEmployeeSimpleList,
  getEmployeeSimplePage,
} from '#/api/hrm/employee';
import { getSimpleDeptList } from '#/api/system/dept';
import { DictTag } from '#/components/dict-tag';

const emit = defineEmits<{
  selected: [rows: HrmEmployeeRespVO[]];
}>();

const open = ref(false);
const multiple = ref(false);
const entryStatus = ref<number>();
const disabledIds = ref<number[]>([]);
const enabledIds = ref<number[] | undefined>(undefined);
const selectedRowMap = ref(new Map<number, HrmEmployeeRespVO>());
const selectedRadioId = ref<number>();
const selectedRadioRow = ref<HrmEmployeeRespVO>();

/** 列表的搜索表单 */
function useGridFormSchema(): VbenFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: '员工姓名',
      component: 'Input',
      componentProps: { clearable: true, placeholder: '请输入员工姓名' },
    },
    {
      fieldName: 'jobNumber',
      label: '工号',
      component: 'Input',
      componentProps: { clearable: true, placeholder: '请输入工号' },
    },
    {
      fieldName: 'deptId',
      label: '部门',
      component: 'ApiTreeSelect',
      componentProps: {
        api: async () => handleTree(await getSimpleDeptList()),
        labelField: 'name',
        valueField: 'id',
        childrenField: 'children',
        placeholder: '请选择部门',
        clearable: true,
        defaultExpandAll: true,
        filterable: true,
        checkStrictly: true,
      },
    },
  ];
}

/** 列表的字段 */
function useGridColumns(
  isMulti: boolean,
): VxeTableGridOptions<HrmEmployeeRespVO>['columns'] {
  return [
    {
      type: isMulti ? 'checkbox' : undefined,
      width: 50,
      slots: isMulti ? undefined : { default: 'radio' },
    },
    { field: 'name', title: '员工姓名', minWidth: 120 },
    { field: 'jobNumber', title: '工号', minWidth: 110 },
    { field: 'deptName', title: '部门', minWidth: 120 },
    { field: 'mobile', title: '手机号', minWidth: 130 },
    {
      field: 'entryStatus',
      title: '入职状态',
      minWidth: 100,
      slots: { default: 'entryStatus' },
    },
  ];
}

/** 是否禁止选择该员工 */
function isRowDisabled(row: HrmEmployeeRespVO) {
  if (!row.id || disabledIds.value.includes(row.id)) {
    return true;
  }
  if (enabledIds.value !== undefined && !enabledIds.value.includes(row.id)) {
    return true;
  }
  if (
    entryStatus.value !== undefined &&
    row.entryStatus !== entryStatus.value
  ) {
    return true;
  }
  return false;
}

/** 处理多选变化：只替换当前页的选中行，保留其他页已选员工 */
function handleCheckboxChange({ records }: { records: HrmEmployeeRespVO[] }) {
  for (const row of gridApi.grid?.getData() || []) {
    if (row.id) {
      selectedRowMap.value.delete(row.id);
    }
  }
  for (const row of records) {
    if (row.id) {
      selectedRowMap.value.set(row.id, row);
    }
  }
}

/** 回显当前页的选中状态 */
async function applyCurrentPageSelection() {
  if (!multiple.value || !gridApi.grid) {
    return;
  }
  await nextTick();
  const rows = (gridApi.grid.getData() as HrmEmployeeRespVO[]).filter(
    (row) => row.id && selectedRowMap.value.has(row.id),
  );
  await gridApi.grid.clearCheckboxRow();
  await gridApi.grid.setCheckboxRow(rows, true);
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: { schema: useGridFormSchema() },
  gridOptions: {
    columns: useGridColumns(false),
    height: 420,
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async (
          { page }: { page: { currentPage: number; pageSize: number } },
          formValues: Record<string, unknown>,
        ) =>
          getEmployeeSimplePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            entryStatus: entryStatus.value,
            ...formValues,
          }),
        querySuccess: applyCurrentPageSelection,
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    checkboxConfig: {
      checkMethod: ({ row }: { row: HrmEmployeeRespVO }) => !isRowDisabled(row),
    },
  },
  gridEvents: {
    checkboxChange: handleCheckboxChange,
    checkboxAll: handleCheckboxChange,
    cellClick: ({ row }: { row: HrmEmployeeRespVO }) => {
      if (multiple.value || isRowDisabled(row) || !row.id) {
        return;
      }
      selectedRadioId.value = row.id;
      selectedRadioRow.value = row;
    },
  },
});

/** 打开员工选择弹窗 */
async function handleOpen(options: {
  disabledIds?: number[];
  enabledIds?: number[];
  entryStatus?: number;
  multiple?: boolean;
  selectedIds?: number[];
  title?: string;
}) {
  multiple.value = options.multiple ?? false;
  entryStatus.value = options.entryStatus;
  disabledIds.value = options.disabledIds || [];
  enabledIds.value = options.enabledIds;
  selectedRowMap.value = new Map();
  selectedRadioId.value = undefined;
  selectedRadioRow.value = undefined;
  open.value = true;
  gridApi.setGridOptions({ columns: useGridColumns(multiple.value) });
  const preselectedIds = (options.selectedIds || []).filter(
    (id) => !disabledIds.value.includes(id),
  );
  if (preselectedIds.length > 0) {
    const rows = await getEmployeeSimpleList(preselectedIds);
    for (const row of rows) {
      if (row.id) {
        selectedRowMap.value.set(row.id, row);
      }
    }
    if (!multiple.value) {
      selectedRadioId.value = preselectedIds[0];
      selectedRadioRow.value = rows[0];
    }
  }
  await nextTick();
  await gridApi.formApi.reset();
  await nextTick();
  const formValues = await gridApi.formApi.getValues();
  gridApi.formApi.setLatestSubmissionValues(formValues);
  await gridApi.reload(formValues);
}

/** 确认选择员工 */
function handleConfirm() {
  const singleSelection = selectedRadioRow.value
    ? [selectedRadioRow.value]
    : [];
  const rows = multiple.value
    ? [...selectedRowMap.value.values()]
    : singleSelection;
  if (rows.length === 0) {
    ElMessage.warning('请选择员工');
    return;
  }
  emit('selected', rows);
  open.value = false;
}

/** 供父组件打开选择器 */
defineExpose({ open: handleOpen });
</script>

<template>
  <ElDialog
    v-model="open"
    append-to-body
    destroy-on-close
    title="选择员工"
    width="960px"
  >
    <Grid>
      <template #radio="{ row }">
        <ElRadioGroup v-model="selectedRadioId">
          <ElRadio
            :disabled="isRowDisabled(row as HrmEmployeeRespVO)"
            :value="row.id"
            @click.stop
            @change="selectedRadioRow = row as HrmEmployeeRespVO"
          />
        </ElRadioGroup>
      </template>
      <template #entryStatus="{ row }">
        <DictTag
          :type="DICT_TYPE.HRM_EMPLOYEE_ENTRY_STATUS"
          :value="row.entryStatus"
        />
      </template>
    </Grid>
    <div class="mt-4 flex justify-end gap-2">
      <ElButton @click="open = false">取消</ElButton>
      <ElButton type="primary" @click="handleConfirm">确定</ElButton>
    </div>
  </ElDialog>
</template>
