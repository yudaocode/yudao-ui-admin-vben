<!-- 考核指标模板列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { HrmPerformanceAssessmentTemplateRespVO } from '#/api/hrm/performance/config/assessment-template';

import { ref } from 'vue';

import { confirm, DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deletePerformanceAssessmentTemplate,
  deletePerformanceAssessmentTemplateList,
  getPerformanceAssessmentTemplatePage,
} from '#/api/hrm/performance/config/assessment-template';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'HrmPerformanceAssessmentTemplate' });

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const checkedIds = ref<number[]>([]);

/** 刷新列表 */
function handleRefresh() {
  gridApi.query();
}

/** 新增或编辑考核指标模板 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 删除考核指标模板 */
async function handleDelete(id: number) {
  try {
    await confirm($t('ui.actionMessage.deleteConfirm'));
  } catch {
    return;
  }
  await deletePerformanceAssessmentTemplate(id);
  ElMessage.success($t('ui.actionMessage.deleteSuccess'));
  handleRefresh();
}

/** 批量删除考核指标模板 */
async function handleDeleteBatch() {
  if (checkedIds.value.length === 0) {
    return;
  }
  try {
    await confirm($t('ui.actionMessage.deleteConfirm'));
  } catch {
    return;
  }
  await deletePerformanceAssessmentTemplateList(checkedIds.value);
  checkedIds.value = [];
  ElMessage.success($t('ui.actionMessage.deleteSuccess'));
  handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: { schema: useGridFormSchema() },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) =>
          getPerformanceAssessmentTemplatePage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          }),
      },
    },
    rowConfig: { keyField: 'id', isHover: true },
    checkboxConfig: { highlight: true },
    toolbarConfig: { refresh: true, search: true },
  } as VxeTableGridOptions<HrmPerformanceAssessmentTemplateRespVO>,
  gridEvents: {
    checkboxAll: ({
      records,
    }: {
      records: HrmPerformanceAssessmentTemplateRespVO[];
    }) => {
      checkedIds.value = records.map((r) => r.id!).filter(Boolean);
    },
    checkboxChange: ({
      records,
    }: {
      records: HrmPerformanceAssessmentTemplateRespVO[];
    }) => {
      checkedIds.value = records.map((r) => r.id!).filter(Boolean);
    },
  },
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【绩效】绩效模板、绩效计划"
        url="https://doc.iocoder.cn/hrm/performance/template-plan/"
      />
    </template>
    <FormModal @success="handleRefresh" />
    <Grid table-title="考核指标模板">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['模板']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['hrm:performance:assessment-template:create'],
              onClick: () => handleForm(),
            },
            {
              label: '批量删除',
              type: 'danger',
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:performance:assessment-template:delete'],
              disabled: !checkedIds.length,
              onClick: handleDeleteBatch,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['hrm:performance:assessment-template:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['hrm:performance:assessment-template:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm'),
                confirm: () => handleDelete(row.id!),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
