<!-- 薪资档案列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmEmployeeStatusCountRespVO } from '#/api/hrm/employee';
import type { HrmSalaryEmployeeInfoRespVO } from '#/api/hrm/salary/employee-info';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { HrmEmployeeStatusTab } from '@vben/constants';

import { ElButton, ElTabPane, ElTabs } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  getSalaryEmployeeInfoPage,
  getSalaryEmployeeInfoStatusCount,
} from '#/api/hrm/salary/employee-info';

import {
  getSalaryEmployeeStatusTabItems,
  useGridColumns,
  useGridFormSchema,
} from './data';
import BatchForm from './modules/batch-form.vue';
import Form from './modules/form.vue';
import ImportForm from './modules/import-form.vue';

defineOptions({ name: 'HrmSalaryEmployeeInfo' });

const router = useRouter();

const activeStatus = ref(String(HrmEmployeeStatusTab.ACTIVE));
const statusCounts = ref<HrmEmployeeStatusCountRespVO[]>([]);
const checkedEmployeeIds = ref<number[]>([]);

const statusCategory = computed(() => Number(activeStatus.value));

const statusTabOptions = computed(() => {
  const countMap = Object.fromEntries(
    statusCounts.value.map((item) => [item.status, item.count]),
  );
  return getSalaryEmployeeStatusTabItems().map((item) => ({
    label: item.label,
    value: String(item.status),
    count: countMap[item.status] ?? 0,
  }));
});

const [EmployeeInfoModal, employeeInfoModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});
const [BatchModal, batchModalApi] = useVbenModal({
  connectedComponent: BatchForm,
  destroyOnClose: true,
});
const [ImportModal, importModalApi] = useVbenModal({
  connectedComponent: ImportForm,
  destroyOnClose: true,
});
const importType = ref<'change' | 'fix'>('fix'); // 导入类型：fix 定薪，change 调薪

/** 加载各状态员工数 */
async function getStatusCounts() {
  const formValues = await gridApi.formApi.getValues();
  statusCounts.value = await getSalaryEmployeeInfoStatusCount({
    ...formValues,
    statusCategory: statusCategory.value,
  });
}

/** 刷新列表和状态统计 */
async function handleRefresh() {
  checkedEmployeeIds.value = [];
  await Promise.all([gridApi.query(), getStatusCounts()]);
}

/** 切换状态页签 */
function handleStatusTabChange(name: number | string) {
  activeStatus.value = String(name);
  gridApi.reload();
  getStatusCounts();
  checkedEmployeeIds.value = [];
}

/** 查看员工薪资档案 */
function openDetail(employeeId?: number) {
  if (!employeeId) {
    return;
  }
  router.push({
    name: 'HrmSalaryEmployeeInfoDetail',
    params: { id: employeeId },
  });
}

/** 打开定薪调薪弹窗 */
function openSalaryForm(row: HrmSalaryEmployeeInfoRespVO) {
  employeeInfoModalApi.setData({ employeeId: row.employeeId }).open();
}

/** 打开批量调薪弹窗 */
function openBatchForm() {
  batchModalApi.setData([...checkedEmployeeIds.value]).open();
}

/** 打开定薪调薪导入弹窗 */
function openImportForm(type: 'change' | 'fix') {
  importType.value = type;
  importModalApi.open();
}

/** 处理行勾选 */
function handleRowCheckboxChange({
  records,
}: {
  records: HrmSalaryEmployeeInfoRespVO[];
}) {
  checkedEmployeeIds.value = records
    .map((item) => item.employeeId)
    .filter((employeeId): employeeId is number => employeeId !== undefined);
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    handleSubmit: async (values) => {
      gridApi.formApi.setLatestSubmissionValues(values);
      await Promise.all([gridApi.reload(values), getStatusCounts()]);
    },
    handleReset: async () => {
      await gridApi.formApi.reset();
      activeStatus.value = String(HrmEmployeeStatusTab.ACTIVE);
      checkedEmployeeIds.value = [];
      await gridApi.formApi.submit();
    },
    schema: useGridFormSchema(),
    submitOnEnter: true,
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getSalaryEmployeeInfoPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            statusCategory: statusCategory.value,
            ...formValues,
          }),
      },
    },
    rowConfig: {
      isHover: true,
      keyField: 'employeeId',
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
    checkboxConfig: {
      highlight: true,
    },
  } as VxeTableGridOptions<HrmSalaryEmployeeInfoRespVO>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});

/** 初始化 */
onMounted(getStatusCounts);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【薪资】计薪设置、薪资档案"
        url="https://doc.iocoder.cn/hrm/salary/config/"
      />
    </template>
    <EmployeeInfoModal @success="handleRefresh" />
    <BatchModal @success="handleRefresh" />
    <ImportModal :import-type="importType" @success="handleRefresh" />

    <Grid table-title="薪资档案">
      <template #toolbar-actions>
        <ElTabs
          :model-value="activeStatus"
          class="mb-0"
          type="card"
          @tab-change="handleStatusTabChange"
        >
          <ElTabPane
            v-for="item in statusTabOptions"
            :key="item.value"
            :label="`${item.label}（${item.count}）`"
            :name="item.value"
          />
        </ElTabs>
      </template>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '批量调薪',
              type: 'primary',
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:salary:employee-info:update'],
              disabled: checkedEmployeeIds.length === 0,
              onClick: openBatchForm,
            },
            {
              label: '导入定薪',
              icon: ACTION_ICON.UPLOAD,
              auth: ['hrm:salary:employee-info:import'],
              onClick: () => openImportForm('fix'),
            },
            {
              label: '导入调薪',
              icon: ACTION_ICON.UPLOAD,
              auth: ['hrm:salary:employee-info:import'],
              onClick: () => openImportForm('change'),
            },
          ]"
        />
      </template>
      <template #employeeName="{ row }">
        <ElButton link type="primary" @click="openDetail(row.employeeId)">
          {{ row.employeeName }}
        </ElButton>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: row.id ? '调薪' : '定薪',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:salary:employee-info:update'],
              onClick: () => openSalaryForm(row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
