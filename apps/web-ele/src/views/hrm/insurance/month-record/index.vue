<!-- 社保表列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmInsuranceMonthRecordRespVO } from '#/api/hrm/insurance/month-record';

import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { HrmInsuranceMonthStatus } from '@vben/constants';

import { ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  createNextInsuranceMonthRecord,
  deleteInsuranceMonthRecord,
  getInsuranceMonthRecordList,
  getLastInsuranceMonthRecord,
} from '#/api/hrm/insurance/month-record';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import FirstMonthForm from './modules/first-month-form.vue';

defineOptions({ name: 'HrmInsuranceMonthRecord' });

const router = useRouter();
const createLoading = ref(false);
const latestRecord = ref<HrmInsuranceMonthRecordRespVO>();

const [FirstMonthModal, firstMonthModalApi] = useVbenModal({
  connectedComponent: FirstMonthForm,
  destroyOnClose: true,
});

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
    submitOnChange: true,
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      autoLoad: false,
      ajax: {
        query: async (_params, formValues) =>
          getInsuranceMonthRecordList(Number(formValues.year)),
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true, search: true },
  } as VxeTableGridOptions<HrmInsuranceMonthRecordRespVO>,
});

/** 加载最近一期月度社保表 */
async function loadLatestRecord() {
  latestRecord.value = await getLastInsuranceMonthRecord();
}

/** 查看月度社保详情 */
function openDetail(id?: number) {
  if (!id) {
    return;
  }
  router.push({
    name: 'HrmInsuranceMonthRecordDetail',
    params: { id },
  });
}

/** 新建月度社保表 */
function handleCreate() {
  if (!latestRecord.value) {
    firstMonthModalApi.open();
    return;
  }
  return handleCreateNext();
}

/** 首月社保创建成功后刷新 */
async function handleCreateFirstSuccess(year: number) {
  await gridApi.formApi.setFieldValue('year', String(year));
  await loadLatestRecord();
  await gridApi.formApi.submit();
}

/** 新建次月社保 */
async function handleCreateNext() {
  try {
    await confirm({
      content: '新建次月社保后，本月数据将不可修改。请确认要新建次月社保吗？',
      title: '新建确认',
    });
  } catch {
    return;
  }
  createLoading.value = true;
  try {
    openDetail(await createNextInsuranceMonthRecord());
  } finally {
    createLoading.value = false;
  }
}

/** 删除月度社保表 */
async function handleDelete(row: HrmInsuranceMonthRecordRespVO) {
  if (!row.id) {
    return;
  }
  await deleteInsuranceMonthRecord(row.id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess', [row.title]));
  await loadLatestRecord();
  await gridApi.query();
}

/** 是否为最近一期未归档记录 */
function isLatestEditableRecord(row: HrmInsuranceMonthRecordRespVO) {
  return (
    row.id === latestRecord.value?.id &&
    row.status === HrmInsuranceMonthStatus.UNARCHIVED
  );
}

/** 初始化 */
onMounted(async () => {
  await loadLatestRecord();
  if (latestRecord.value?.year) {
    await gridApi.formApi.setFieldValue(
      'year',
      String(latestRecord.value.year),
    );
  }
  await gridApi.formApi.submit();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【社保】社保管理"
        url="https://doc.iocoder.cn/hrm/insurance/"
      />
    </template>
    <Grid table-title="社保表列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: latestRecord ? '新建次月社保表' : '新建首月社保表',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:insurance:month-record:create'],
              loading: createLoading,
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #title="{ row }">
        <a @click="openDetail(row.id)">{{ row.title }}</a>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '删除',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:insurance:month-record:delete'],
              ifShow: isLatestEditableRecord(row),
              popConfirm: {
                title: `确认删除“${row.title}”吗？`,
                confirm: () => handleDelete(row),
              },
            },
          ]"
        />
      </template>
    </Grid>
    <FirstMonthModal @success="handleCreateFirstSuccess" />
  </Page>
</template>
