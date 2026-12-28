<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmSalaryChangeRecordRespVO } from '#/api/hrm/salary/change-record';

import { onMounted, ref } from 'vue';

import {
  HrmSalaryChangeRecordStatus,
  HrmSalaryRecordType,
} from '@vben/constants';

import { Card, message } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  cancelSalaryChangeRecord,
  deleteSalaryChangeRecord,
  getSalaryChangeRecordList,
} from '#/api/hrm/salary/change-record';
import { $t } from '#/locales';

import { useChangeRecordGridColumns } from '../../data';

defineOptions({ name: 'HrmSalaryChangeRecordList' });

const props = defineProps<{ employeeId: number }>();
const emit = defineEmits<{
  change: [];
  edit: [record: HrmSalaryChangeRecordRespVO];
}>();
const recordList = ref<HrmSalaryChangeRecordRespVO[]>([]);

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useChangeRecordGridColumns(),
    minHeight: 240,
    pagerConfig: { enabled: false },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<HrmSalaryChangeRecordRespVO>,
});

/** 加载调薪记录 */
async function getList() {
  gridApi.setLoading(true);
  try {
    recordList.value = await getSalaryChangeRecordList(props.employeeId);
    await gridApi.grid.reloadData(recordList.value);
  } finally {
    gridApi.setLoading(false);
  }
}

/** 是否可编辑该调薪记录 */
function canEditRecord(record: HrmSalaryChangeRecordRespVO) {
  if (record.recordType !== HrmSalaryRecordType.FIXED) {
    return record.status !== HrmSalaryChangeRecordStatus.EFFECTIVE;
  }
  return !recordList.value.some(
    (item) =>
      item.recordType === HrmSalaryRecordType.CHANGE &&
      item.status !== HrmSalaryChangeRecordStatus.CANCELLED,
  );
}

/** 取消调薪记录 */
async function handleCancel(recordId?: number) {
  if (!recordId) {
    return;
  }
  await cancelSalaryChangeRecord(recordId);
  message.success($t('ui.actionMessage.updateSuccess'));
  await getList();
  emit('change');
}

/** 删除调薪记录 */
async function handleDelete(recordId?: number) {
  if (!recordId) {
    return;
  }
  await deleteSalaryChangeRecord(recordId);
  message.success($t('ui.actionMessage.deleteSuccess'));
  await getList();
  emit('change');
}

/** 初始化 */
onMounted(getList);

defineExpose({ getList });
</script>

<template>
  <Card>
    <Grid class="w-full">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '编辑',
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:salary:employee-info:update'],
              ifShow: canEditRecord(row),
              onClick: () => emit('edit', row),
            },
            {
              label: '取消',
              type: 'link',
              icon: ACTION_ICON.CLOSE,
              auth: ['hrm:salary:employee-info:update'],
              ifShow: row.status === HrmSalaryChangeRecordStatus.PENDING,
              popConfirm: {
                title: '确认取消该待生效的薪资调整吗？',
                confirm: handleCancel.bind(null, row.id),
              },
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:salary:change-record:delete'],
              ifShow: row.status !== HrmSalaryChangeRecordStatus.EFFECTIVE,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm'),
                confirm: handleDelete.bind(null, row.id),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Card>
</template>
