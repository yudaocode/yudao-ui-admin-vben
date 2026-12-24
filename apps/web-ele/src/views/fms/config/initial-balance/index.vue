<!-- 初始余额页 -->
<script lang="ts" setup>
import type { FmsInitialBalanceViewRow } from './data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { FmsAuxiliaryItemRespVO } from '#/api/fms/config/auxiliary/item';
import type {
  FmsInitialBalanceAmountsSaveReqVO,
  FmsInitialBalanceBalanceSaveReqVO,
  FmsInitialBalanceRespVO,
} from '#/api/fms/config/initial-balance';

import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { onBeforeRouteLeave } from 'vue-router';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import {
  CommonStatusEnum,
  DICT_TYPE,
  FMS_DEBIT_CREDIT_DIRECTION,
  FMS_SUBJECT_TYPE,
} from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { download } from '@vben/utils';

import dayjs from 'dayjs';
import { ElAlert, ElButton, ElMessage, ElOption, ElSelect } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getAccountSet } from '#/api/fms/config/account-set';
import {
  exportInitialBalance,
  getInitialBalanceList,
  saveInitialBalance,
} from '#/api/fms/config/initial-balance';
import { useFmsStore } from '#/views/fms/store/fms';
import { formatFmsAmount, formatFmsQuantity } from '#/views/fms/utils';

import { AMOUNT_FIELDS, DIRECT_SUM_FIELDS, useGridColumns } from './data';
import AmountInput from './modules/amount-input.vue';
import AssistForm from './modules/assist-form.vue';
import ImportForm from './modules/import-form.vue';
import TrialBalanceDialog from './modules/trial-balance-dialog.vue';

defineOptions({ name: 'FmsInitialBalance' });

const subjectTypeOptions = getIntDictOptions(DICT_TYPE.FMS_SUBJECT_TYPE);

/** 辅助核算余额 */
type AssistBalance = FmsInitialBalanceRespVO['assistBalances'][number];

/** 辅助核算明细行的数据源：已保存的辅助核算余额，或新增时尚无组合编号的明细 */
type AssistViewSource = Partial<AssistBalance> &
  Pick<AssistBalance, 'auxiliaries'>;

const fmsStore = useFmsStore();
const saving = ref(false);
const exportLoading = ref(false);
const edited = ref(false); // 是否存在未保存修改
const subjectType = ref<number>(FMS_SUBJECT_TYPE.ASSET);
const tableData = ref<FmsInitialBalanceViewRow[]>([]);
const accountStartTime = ref<Date>();
const currentMonth = ref<string>();
const assistSubject = ref<FmsInitialBalanceViewRow>(); // 正在添加辅助核算明细的科目
const accountSetId = computed(() => fmsStore.getAccountSetId);
const isJanuary = computed(
  () =>
    !!accountStartTime.value &&
    new Date(accountStartTime.value).getMonth() === 0,
); // 账套是否从一月启用
const editable = computed(
  () =>
    !!accountStartTime.value &&
    !!currentMonth.value &&
    currentMonth.value === dayjs(accountStartTime.value).format('YYYY-MM'),
); // 是否可编辑，结账后初始余额不可修改
const showProfitLoss = computed(
  () => subjectType.value === FMS_SUBJECT_TYPE.PROFIT_LOSS,
); // 是否展示实际损益发生额

const [AssistFormModal, assistFormModalApi] = useVbenModal({
  connectedComponent: AssistForm,
  destroyOnClose: true,
});
const [ImportFormModal, importFormModalApi] = useVbenModal({
  connectedComponent: ImportForm,
  destroyOnClose: true,
});
const [TrialBalanceModal, trialBalanceModalApi] = useVbenModal({
  connectedComponent: TrialBalanceDialog,
  destroyOnClose: true,
});

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    border: true,
    columns: useGridColumns({ isJanuary: false, showProfitLoss: false }),
    height: 'auto',
    pagerConfig: { enabled: false },
    rowConfig: {
      keyField: 'rowKey',
      isHover: true,
    },
    toolbarConfig: { enabled: false },
  } as VxeTableGridOptions<FmsInitialBalanceViewRow>,
});

watch(accountSetId, () => loadPage());

/** 账套启用期间、科目类别变化时重建表格列 */
watch([isJanuary, showProfitLoss], () => {
  gridApi.setGridOptions({
    columns: useGridColumns({
      isJanuary: isJanuary.value,
      showProfitLoss: showProfitLoss.value,
    }),
  });
});

/** 加载账套信息、初始余额列表和当前会计期间 */
async function loadPage() {
  if (!accountSetId.value) {
    tableData.value = [];
    gridApi.setGridOptions({ data: [] });
    return;
  }
  gridApi.setLoading(true);
  try {
    const [accountSet, balances, month] = await Promise.all([
      getAccountSet(accountSetId.value),
      getInitialBalanceList(accountSetId.value, subjectType.value),
      fmsStore.loadCurrentMonth(),
    ]);
    accountStartTime.value = accountSet.startTime;
    currentMonth.value = month;
    tableData.value = buildViewRows(balances);
    gridApi.setGridOptions({ data: tableData.value });
    edited.value = false;
  } finally {
    gridApi.setLoading(false);
  }
}

/** 切换科目类别 */
async function changeSubjectType(value: unknown) {
  const type = Number(value);
  if (edited.value) {
    try {
      await confirm('当前修改尚未保存，确定放弃修改并切换科目类别吗？');
    } catch {
      return;
    }
  }
  if (isJanuary.value && type === FMS_SUBJECT_TYPE.PROFIT_LOSS) {
    ElMessage.warning('年初启用的账套不需要录入损益初始余额');
    return;
  }
  subjectType.value = type;
  await loadPage();
}

/** 导入初始余额 */
function handleImport() {
  if (!accountSetId.value) {
    return;
  }
  importFormModalApi.setData({ accountSetId: accountSetId.value }).open();
}

/** 打开试算平衡 */
function openTrialBalance() {
  if (!accountSetId.value) {
    return;
  }
  trialBalanceModalApi.setData({ accountSetId: accountSetId.value }).open();
}

/** 导出初始余额 */
async function handleExport() {
  if (!accountSetId.value || exportLoading.value) {
    return;
  }
  exportLoading.value = true;
  try {
    const data = await exportInitialBalance(accountSetId.value);
    download.excel(data, '财务初始余额.xlsx');
  } finally {
    exportLoading.value = false;
  }
}

/** 构建平铺行：父级科目在前，辅助明细紧跟所属科目 */
function buildViewRows(
  list: FmsInitialBalanceRespVO[],
): FmsInitialBalanceViewRow[] {
  const rows: FmsInitialBalanceViewRow[] = [];
  const levelMap = new Map<number, number>();
  const parentIds = new Set(list.map((item) => item.parentId));
  list.forEach((item) => {
    const level = (item.parentId ? levelMap.get(item.parentId) || 0 : 0) + 1;
    levelMap.set(item.subjectId, level);
    const subjectRow: FmsInitialBalanceViewRow = {
      ...item,
      rowKey: `subject-${item.subjectId}`,
      isLeaf: !parentIds.has(item.subjectId),
      level,
    };
    rows.push(subjectRow);
    item.assistBalances.forEach((assist, index) => {
      rows.push(buildAssistViewRow(subjectRow, assist, index));
    });
  });
  return rows;
}

/** 构建辅助核算明细行 */
function buildAssistViewRow(
  subject: FmsInitialBalanceViewRow,
  assist: AssistViewSource,
  index: number,
): FmsInitialBalanceViewRow {
  return {
    ...subject,
    ...assist,
    rowKey: `assist-${subject.subjectId}-${assist.assistCombinationId || index}`,
    isAssist: true,
    level: subject.level + 1,
    auxiliaryItemIds: assist.auxiliaries.map((item) => item.itemId),
    assistBalances: [],
  };
}

/** 判断科目是否已停用，辅助明细行沿用所属科目的状态 */
function isSubjectDisabled(row: FmsInitialBalanceViewRow) {
  return row.subjectStatus === CommonStatusEnum.DISABLE;
}

/** 判断是否可编辑：未停用科目的辅助明细行，或未启用辅助核算的末级科目行 */
function canEdit(row: FmsInitialBalanceViewRow) {
  return (
    fmsStore.isAccountSetWritable &&
    editable.value &&
    !isSubjectDisabled(row) &&
    (row.isAssist || (row.isLeaf && !row.auxiliaryAccounting))
  );
}

/** 判断是否可添加明细：未停用且启用辅助核算的末级科目行 */
function canAddAssist(row: FmsInitialBalanceViewRow) {
  return (
    fmsStore.isAccountSetWritable &&
    editable.value &&
    !isSubjectDisabled(row) &&
    !row.isAssist &&
    row.isLeaf &&
    row.auxiliaryAccounting
  );
}

/** 获得行名称，辅助明细行拼接“科目名称_项目名称” */
function getRowName(row: FmsInitialBalanceViewRow) {
  if (!row.isAssist) {
    return row.subjectName;
  }
  return `${row.subjectName}_${row.auxiliaries?.map((item) => item.name).join('_')}`;
}

/** 打开添加明细弹窗 */
function openAssistForm(row: FmsInitialBalanceViewRow) {
  if (!accountSetId.value) {
    return;
  }
  assistSubject.value = row;
  assistFormModalApi.setData(row).open();
}

/** 添加辅助核算明细 */
function handleAdd(combinations: FmsAuxiliaryItemRespVO[][]) {
  const subject = assistSubject.value;
  if (!subject) {
    return;
  }
  // 插入到所属科目的最后一条辅助明细之后
  let insertIndex =
    tableData.value.findIndex((row) => row.rowKey === subject.rowKey) + 1;
  while (
    insertIndex < tableData.value.length &&
    tableData.value[insertIndex]!.isAssist &&
    tableData.value[insertIndex]!.subjectId === subject.subjectId
  ) {
    insertIndex++;
  }
  const newRows = combinations
    .filter(
      (items) =>
        !tableData.value.some(
          (row) =>
            row.isAssist &&
            row.subjectId === subject.subjectId &&
            row.auxiliaryItemIds?.length === items.length &&
            items.every((item) => row.auxiliaryItemIds?.includes(item.id)),
        ),
    )
    .map((items, index) =>
      buildAssistViewRow(
        subject,
        {
          ...zeroAmounts(),
          auxiliaries: subject.auxiliaryConfigs.map((config, configIndex) => {
            const item = items[configIndex]!;
            return {
              type: config.type,
              typeId: config.auxiliaryTypeId,
              itemId: item.id,
              name: item.name,
            };
          }),
        },
        Date.now() + index,
      ),
    );
  if (newRows.length === 0) {
    ElMessage.warning('所选辅助核算明细均已存在');
    return;
  }
  tableData.value.splice(insertIndex, 0, ...newRows);
  gridApi.setGridOptions({ data: tableData.value });
  edited.value = true;
  aggregateRows();
}

/** 移除辅助核算明细 */
function handleRemove(row: FmsInitialBalanceViewRow) {
  tableData.value = tableData.value.filter(
    (item) => item.rowKey !== row.rowKey,
  );
  gridApi.setGridOptions({ data: tableData.value });
  edited.value = true;
  aggregateRows();
}

/** 金额变化时按余额方向重算年初余额，并汇总父级 */
function handleAmountChange(row: FmsInitialBalanceViewRow) {
  if (!isJanuary.value) {
    if (row.balanceDirection === FMS_DEBIT_CREDIT_DIRECTION.DEBIT) {
      row.yearOpeningAmount =
        row.openingAmount - row.yearDebitAmount + row.yearCreditAmount;
      row.yearOpeningQuantity =
        row.openingQuantity - row.yearDebitQuantity + row.yearCreditQuantity;
    } else {
      row.yearOpeningAmount =
        row.openingAmount + row.yearDebitAmount - row.yearCreditAmount;
      row.yearOpeningQuantity =
        row.openingQuantity + row.yearDebitQuantity - row.yearCreditQuantity;
    }
  }
  edited.value = true;
  aggregateRows();
}

/** 实际损益发生额变化时标记未保存并汇总父级 */
function handleProfitLossAmountChange() {
  edited.value = true;
  aggregateRows();
}

/** 汇总父级科目余额：辅助明细计入所属科目，子科目计入父科目 */
function aggregateRows() {
  const rows = tableData.value;
  const subjectMap = new Map<number, FmsInitialBalanceViewRow>();
  // 1. 非末级科目和启用辅助核算的科目由明细汇总，先清零
  rows.forEach((row) => {
    if (row.isAssist) {
      return;
    }
    subjectMap.set(row.subjectId, row);
    if (!row.isLeaf || row.auxiliaryAccounting) {
      AMOUNT_FIELDS.forEach((field) => (row[field] = 0));
    }
  });
  // 2. 平铺列表父级在前，倒序遍历时子级先完成汇总，再逐级累加到父级
  for (let index = rows.length - 1; index >= 0; index--) {
    const row = rows[index]!;
    const parent = row.isAssist
      ? subjectMap.get(row.subjectId)
      : subjectMap.get(row.parentId!);
    if (!parent) {
      continue;
    }
    AMOUNT_FIELDS.forEach((field) => {
      const amount = Number(row[field] || 0);
      parent[field] =
        Number(parent[field] || 0) +
        (DIRECT_SUM_FIELDS.has(field) ||
        row.balanceDirection === parent.balanceDirection
          ? amount
          : -amount);
    });
  }
}

/** 保存初始余额 */
async function handleSave() {
  if (!accountSetId.value || !editable.value) {
    return;
  }
  // 停用科目及其辅助明细只展示，不提交
  const assistRows = tableData.value.filter((row) => row.isAssist);
  const balances: FmsInitialBalanceBalanceSaveReqVO[] = tableData.value
    .filter((row) => !row.isAssist && row.isLeaf && !isSubjectDisabled(row))
    .map((row) => ({
      subjectId: row.subjectId,
      ...pickAmounts(row),
      assistBalances: assistRows
        .filter((item) => item.subjectId === row.subjectId)
        .map((item) => ({
          auxiliaryItemIds: item.auxiliaryItemIds || [],
          ...pickAmounts(item),
        })),
    }));
  if (balances.length === 0) {
    ElMessage.warning('没有可保存的启用科目');
    return;
  }
  if (
    subjectType.value === FMS_SUBJECT_TYPE.PROFIT_LOSS &&
    balances.some((item) => Math.abs(item.yearOpeningAmount ?? 0) >= 0.005)
  ) {
    ElMessage.warning('损益类科目的年初余额必须为 0');
    return;
  }
  saving.value = true;
  try {
    await saveInitialBalance(accountSetId.value, balances);
    ElMessage.success('保存成功');
    await loadPage();
  } finally {
    saving.value = false;
  }
}

/** 提取行的金额和数量字段 */
function pickAmounts(
  row: FmsInitialBalanceViewRow,
): FmsInitialBalanceAmountsSaveReqVO {
  return {
    openingAmount: Number(row.openingAmount || 0),
    openingQuantity: Number(row.openingQuantity || 0),
    yearDebitAmount: Number(row.yearDebitAmount || 0),
    yearDebitQuantity: Number(row.yearDebitQuantity || 0),
    yearCreditAmount: Number(row.yearCreditAmount || 0),
    yearCreditQuantity: Number(row.yearCreditQuantity || 0),
    yearOpeningAmount: Number(row.yearOpeningAmount || 0),
    yearOpeningQuantity: Number(row.yearOpeningQuantity || 0),
    profitLossAmount: Number(row.profitLossAmount || 0),
    profitLossQuantity: Number(row.profitLossQuantity || 0),
  };
}

/** 构建全零的金额和数量字段 */
function zeroAmounts(): FmsInitialBalanceAmountsSaveReqVO {
  return {
    openingAmount: 0,
    openingQuantity: 0,
    yearDebitAmount: 0,
    yearDebitQuantity: 0,
    yearCreditAmount: 0,
    yearCreditQuantity: 0,
    yearOpeningAmount: 0,
    yearOpeningQuantity: 0,
    profitLossAmount: 0,
    profitLossQuantity: 0,
  };
}

/** 浏览器刷新或关闭前提示未保存修改 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!edited.value) {
    return;
  }
  event.preventDefault();
  event.returnValue = '';
}

/** 初始化 */
onMounted(() => {
  window.addEventListener('beforeunload', handleBeforeUnload);
  loadPage();
});

/** 卸载 */
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', handleBeforeUnload);
});

onBeforeRouteLeave(async () => {
  if (!edited.value) {
    return true;
  }
  try {
    await confirm('当前修改尚未保存，确定放弃修改并离开页面吗？');
    edited.value = false;
    return true;
  } catch {
    return false;
  }
});
</script>

<template>
  <Page auto-content-height content-class="flex flex-col overflow-hidden">
    <template #doc>
      <DocAlert
        title="【设置】币别、科目、辅助核算、初始余额"
        url="https://doc.iocoder.cn/fms/config/accounting/"
      />
    </template>
    <AssistFormModal @success="handleAdd" />
    <ImportFormModal @success="loadPage" />
    <TrialBalanceModal />

    <!-- 科目类别和操作按钮 -->
    <div class="mb-4 flex shrink-0 items-center gap-2">
      <span class="shrink-0 text-sm">科目类别</span>
      <ElSelect
        :model-value="subjectType"
        class="!w-60"
        @change="changeSubjectType"
      >
        <ElOption
          v-for="item in subjectTypeOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
      <ElButton
        v-if="editable && fmsStore.isAccountSetWritable"
        v-access:code="['fms:config:initial-balance:update']"
        :loading="saving"
        type="primary"
        @click="handleSave"
      >
        保存
      </ElButton>
      <ElButton
        v-access:code="['fms:config:initial-balance:query']"
        @click="openTrialBalance"
      >
        试算平衡
      </ElButton>
      <ElButton
        v-if="editable && fmsStore.isAccountSetWritable"
        v-access:code="['fms:config:initial-balance:import']"
        @click="handleImport"
      >
        <IconifyIcon class="mr-1" icon="ep:upload" />
        导入
      </ElButton>
      <ElButton
        v-access:code="['fms:config:initial-balance:export']"
        :loading="exportLoading"
        @click="handleExport"
      >
        <IconifyIcon class="mr-1" icon="ep:download" />
        导出
      </ElButton>
    </div>

    <!-- 提示信息 -->
    <ElAlert
      v-if="isJanuary"
      class="mb-4 shrink-0"
      :closable="false"
      show-icon
      title="账套从一月启用，只需录入期初余额"
      type="info"
    />
    <ElAlert
      v-if="accountStartTime && !editable"
      class="mb-4 shrink-0"
      :closable="false"
      show-icon
      title="账套已结账，初始余额不可修改"
      type="warning"
    />
    <ElAlert
      v-if="edited"
      class="mb-4 shrink-0"
      :closable="false"
      show-icon
      title="当前修改尚未保存，切换科目类别或离开页面前请先保存"
      type="warning"
    />

    <!-- 初始余额表格 -->
    <Grid class="min-h-0 flex-1">
      <template #subjectCode="{ row }">
        <span :class="{ 'text-muted-foreground': row.isAssist }">
          {{ row.subjectCode }}
        </span>
      </template>
      <template #subjectName="{ row }">
        <span
          :class="{ 'text-muted-foreground': row.isAssist }"
          :style="{ paddingLeft: `${(row.level - 1) * 14}px` }"
        >
          {{ getRowName(row) }}
        </span>
        <span
          v-if="isSubjectDisabled(row)"
          class="ml-2 text-xs text-destructive"
        >
          科目已停用
        </span>
        <ElButton
          v-if="canAddAssist(row)"
          class="ml-2"
          link
          size="small"
          type="primary"
          @click="openAssistForm(row)"
        >
          <IconifyIcon icon="ep:plus" />
          添加明细
        </ElButton>
        <ElButton
          v-if="row.isAssist && canEdit(row)"
          class="ml-2"
          link
          size="small"
          type="danger"
          @click="handleRemove(row)"
        >
          删除
        </ElButton>
      </template>
      <template #balanceDirection="{ row }">
        {{
          row.balanceDirection === FMS_DEBIT_CREDIT_DIRECTION.DEBIT
            ? '借'
            : '贷'
        }}
      </template>

      <template #openingQuantity="{ row }">
        <AmountInput
          v-if="canEdit(row) && row.quantityAccounting"
          v-model="row.openingQuantity"
          :precision="4"
          @change="handleAmountChange(row)"
        />
        <span v-else>
          {{ formatFmsQuantity(row.openingQuantity, row.quantityAccounting) }}
        </span>
      </template>
      <template #openingAmount="{ row }">
        <AmountInput
          v-if="canEdit(row)"
          v-model="row.openingAmount"
          @change="handleAmountChange(row)"
        />
        <span v-else>{{ formatFmsAmount(row.openingAmount) }}</span>
      </template>

      <template #yearDebitQuantity="{ row }">
        <AmountInput
          v-if="canEdit(row) && row.quantityAccounting"
          v-model="row.yearDebitQuantity"
          :precision="4"
          @change="handleAmountChange(row)"
        />
        <span v-else>
          {{ formatFmsQuantity(row.yearDebitQuantity, row.quantityAccounting) }}
        </span>
      </template>
      <template #yearDebitAmount="{ row }">
        <AmountInput
          v-if="canEdit(row)"
          v-model="row.yearDebitAmount"
          @change="handleAmountChange(row)"
        />
        <span v-else>{{ formatFmsAmount(row.yearDebitAmount) }}</span>
      </template>

      <template #yearCreditQuantity="{ row }">
        <AmountInput
          v-if="canEdit(row) && row.quantityAccounting"
          v-model="row.yearCreditQuantity"
          :precision="4"
          @change="handleAmountChange(row)"
        />
        <span v-else>
          {{
            formatFmsQuantity(row.yearCreditQuantity, row.quantityAccounting)
          }}
        </span>
      </template>
      <template #yearCreditAmount="{ row }">
        <AmountInput
          v-if="canEdit(row)"
          v-model="row.yearCreditAmount"
          @change="handleAmountChange(row)"
        />
        <span v-else>{{ formatFmsAmount(row.yearCreditAmount) }}</span>
      </template>

      <template #yearOpeningQuantity="{ row }">
        <span>
          {{
            formatFmsQuantity(row.yearOpeningQuantity, row.quantityAccounting)
          }}
        </span>
      </template>
      <template #yearOpeningAmount="{ row }">
        <span>{{ formatFmsAmount(row.yearOpeningAmount) }}</span>
      </template>

      <template #profitLossQuantity="{ row }">
        <AmountInput
          v-if="canEdit(row) && row.quantityAccounting"
          v-model="row.profitLossQuantity"
          :precision="4"
          @change="handleProfitLossAmountChange"
        />
        <span v-else>
          {{
            formatFmsQuantity(row.profitLossQuantity, row.quantityAccounting)
          }}
        </span>
      </template>
      <template #profitLossAmount="{ row }">
        <AmountInput
          v-if="canEdit(row)"
          v-model="row.profitLossAmount"
          @change="handleProfitLossAmountChange"
        />
        <span v-else>{{ formatFmsAmount(row.profitLossAmount) }}</span>
      </template>
    </Grid>
  </Page>
</template>
