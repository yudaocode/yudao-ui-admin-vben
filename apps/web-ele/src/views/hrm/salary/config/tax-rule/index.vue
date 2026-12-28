<!-- 计税规则列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmSalaryTaxRuleRespVO } from '#/api/hrm/salary/config/tax-rule';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE, HrmSalaryTaxCycleTypeOptions } from '@vben/constants';

import { ElMessage, ElTag } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteSalaryTaxRule,
  getSalaryTaxRuleList,
} from '#/api/hrm/salary/config/tax-rule';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';
import { formatHrmYesNo } from '#/views/hrm/utils';

import Form from './modules/form.vue';

defineOptions({ name: 'HrmSalaryTaxRule' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑计税规则 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除计税规则 */
async function handleDelete(row: HrmSalaryTaxRuleRespVO) {
  try {
    await confirm(`确认删除计税规则"${row.name}"吗？`);
  } catch {
    return;
  }
  await deleteSalaryTaxRule(row.id!);
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: [
      { field: 'name', title: '方案名称', minWidth: 180 },
      {
        field: 'type',
        title: '个税类型',
        width: 140,
        slots: { default: 'type' },
      },
      {
        field: 'cycleType',
        title: '计税周期',
        minWidth: 360,
        slots: { default: 'cycleType' },
      },
      {
        field: 'taxEnabled',
        title: '是否计税',
        width: 100,
        slots: { default: 'taxEnabled' },
      },
      {
        field: 'threshold',
        title: '起征点',
        width: 120,
        formatter: ({ cellValue }) =>
          cellValue === null || cellValue === undefined
            ? '-'
            : `${cellValue}元/月`,
      },
      {
        field: 'decimalScale',
        title: '个税结果保留小数位',
        width: 170,
        formatter: ({ cellValue }) =>
          cellValue === null || cellValue === undefined
            ? '-'
            : `保留${cellValue}位小数`,
      },
      {
        field: 'usedGroupCount',
        title: '适用薪资组',
        minWidth: 170,
        formatter: ({ cellValue }) => `${cellValue ?? 0}个薪资组正在使用`,
      },
      {
        title: '操作',
        width: 140,
        fixed: 'right',
        slots: { default: 'actions' },
      },
    ],
    height: 'auto',
    pagerConfig: { enabled: false },
    proxyConfig: {
      ajax: {
        query: async () => {
          const list = await getSalaryTaxRuleList();
          return {
            list,
            total: list.length,
          };
        },
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    toolbarConfig: { refresh: true },
  } as VxeTableGridOptions<HrmSalaryTaxRuleRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【薪资】计薪设置、薪资档案"
        url="https://doc.iocoder.cn/hrm/salary/config/"
      />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid>
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '新增计税规则',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:salary:tax-rule:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>
      <template #type="{ row }">
        <DictTag :type="DICT_TYPE.HRM_SALARY_TAX_TYPE" :value="row.type" />
      </template>
      <template #cycleType="{ row }">
        {{
          HrmSalaryTaxCycleTypeOptions.find(
            (item) => item.value === row.cycleType,
          )?.label
        }}
      </template>
      <template #taxEnabled="{ row }">
        <ElTag
          v-if="row.taxEnabled != null"
          :color="row.taxEnabled ? 'success' : 'default'"
        >
          {{ formatHrmYesNo(row.taxEnabled) }}
        </ElTag>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              link: true,
              auth: ['hrm:salary:tax-rule:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              auth: ['hrm:salary:tax-rule:delete'],
              onClick: handleDelete.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
