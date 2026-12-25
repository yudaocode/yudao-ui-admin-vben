<!-- 多栏账页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { FmsSubjectRespVO } from '#/api/fms/config/subject';
import type {
  FmsLedgerDetailRespVO,
  FmsLedgerListReqVO,
  FmsLedgerMultiColumnRespVO,
} from '#/api/fms/ledger';

import { computed, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import {
  download,
  formatDate,
  handleTree,
  traverseTreeValues,
} from '@vben/utils';

import { ElButton, ElCard } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getSimpleSubjectList } from '#/api/fms/config/subject';
import {
  exportLedgerMultiColumn,
  getLedgerMultiColumn,
} from '#/api/fms/ledger';
import { FmsLedgerSearchBar } from '#/views/fms/ledger/components';
import { useFmsStore } from '#/views/fms/store/fms';
import { buildPeriodFilename } from '#/views/fms/utils';

import {
  buildMultiColumnColumns,
  filterParentSubjects,
  getLedgerRowClassName,
  useGridColumns,
} from './data';

defineOptions({ name: 'FmsMultiColumnLedger' });

const router = useRouter();
const fmsStore = useFmsStore();
const accountSetId = computed(() => fmsStore.getAccountSetId);
const subjects = ref<FmsSubjectRespVO[]>([]);
const multiColumnSubjects = computed(() =>
  filterParentSubjects(subjects.value),
);
const result = reactive<FmsLedgerMultiColumnRespVO>({ columns: [], rows: [] });
const currentMonth = formatDate(new Date(), 'YYYY-MM');
const queryParams = reactive<FmsLedgerListReqVO>({
  accountSetId: 0,
  startMonth: currentMonth,
  endMonth: currentMonth,
});
const exportLoading = ref(false);

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async () => {
          if (!accountSetId.value || !queryParams.subjectId) {
            result.columns = [];
            result.rows = [];
            return {
              list: [],
              total: 0,
            };
          }
          Object.assign(result, await getLedgerMultiColumn(queryParams));
          gridApi.setGridOptions({
            columns: buildMultiColumnColumns(result.columns),
          });
          return {
            list: result.rows,
            total: result.rows.length,
          };
        },
      },
    },
    rowClassName: getLedgerRowClassName,
    toolbarConfig: { refresh: true },
  } as VxeTableGridOptions<FmsLedgerDetailRespVO>,
});

watch(accountSetId, () => init());

/** 初始化多栏账页面 */
async function init() {
  if (!accountSetId.value) {
    subjects.value = [];
    result.columns = [];
    result.rows = [];
    await gridApi.reload();
    return;
  }
  queryParams.accountSetId = accountSetId.value;
  const [subjectList, accountingMonth] = await Promise.all([
    getSimpleSubjectList({ accountSetId: accountSetId.value }),
    fmsStore.loadCurrentMonth(),
  ]);
  subjects.value = handleTree(subjectList);
  if (accountingMonth) {
    queryParams.startMonth = accountingMonth;
    queryParams.endMonth = accountingMonth;
  }
  queryParams.subjectId = traverseTreeValues(
    multiColumnSubjects.value,
    (subject) => subject.id!,
  )[0];
  await gridApi.reload();
}

/** 处理查询条件变化 */
function handleQuery(value: Omit<FmsLedgerListReqVO, 'accountSetId'>) {
  Object.assign(queryParams, value, { accountSetId: accountSetId.value || 0 });
  gridApi.reload();
}

/** 打开凭证详情 */
function openVoucher(row: FmsLedgerDetailRespVO) {
  router.push({ name: 'FmsVoucherCreate', query: { id: row.voucherId } });
}

/** 导出多栏账 */
async function handleExport() {
  exportLoading.value = true;
  try {
    const data = await exportLedgerMultiColumn(queryParams);
    download.excel(
      data,
      buildPeriodFilename(
        '多栏账',
        queryParams.startMonth,
        queryParams.endMonth,
      ),
    );
  } finally {
    exportLoading.value = false;
  }
}

/** 初始化 */
onMounted(init);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【账簿】账簿管理"
        url="https://doc.iocoder.cn/fms/ledger/"
      />
    </template>
    <div class="flex h-full flex-col">
      <!-- 搜索工作栏 -->
      <ElCard class="mb-4 shrink-0">
        <FmsLedgerSearchBar
          :end-month="queryParams.endMonth"
          :export-loading="exportLoading"
          permission-prefix="fms:ledger:multi-column"
          print-target="fms-multi-column-ledger-table"
          print-title="多栏账"
          :subjects="multiColumnSubjects"
          :show-subject="true"
          :auto-query="true"
          :start-month="queryParams.startMonth"
          :subject-id="queryParams.subjectId"
          @export="handleExport"
          @search="handleQuery"
        />
      </ElCard>

      <!-- 列表 -->
      <div class="min-h-0 flex-1">
        <Grid id="fms-multi-column-ledger-table">
          <template #voucherNumber="{ row }">
            <ElButton
              v-if="row.voucherId"
              v-access:code="['fms:voucher:query']"
              link
              type="primary"
              class="!p-0"
              @click="openVoucher(row)"
            >
              {{ row.voucherNumber }}
            </ElButton>
          </template>
        </Grid>
      </div>
    </div>
  </Page>
</template>

<style scoped>
:deep(.fms-ledger-summary-row) {
  font-weight: 600;
  background-color: hsl(var(--muted));
}
</style>
