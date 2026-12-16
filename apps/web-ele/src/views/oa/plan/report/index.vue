<script lang="ts" setup>
import type { Dayjs } from 'dayjs';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { OaPlanReportRespVO } from '#/api/oa/plan';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { DICT_TYPE, OA_PLAN_TYPE } from '@vben/constants';
import { formatDateWithPattern } from '@vben/utils';

import dayjs from 'dayjs';
import { ElLink } from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getPlanReportPage } from '#/api/oa/plan';
import { DictTag } from '#/components/dict-tag';

import { useGridColumns, useGridFormSchema } from './data';
import CommentForm from './modules/comment-form.vue';

defineOptions({ name: 'OaPlanReport' });

const [CommentFormModal, commentFormModalApi] = useVbenModal({
  connectedComponent: CommentForm,
  destroyOnClose: true,
});

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 获得统计周期开始时间，周报固定从周一开始，周日归入当前周 */
function getPeriodBeginTime(date: Dayjs, type: number) {
  if (type === OA_PLAN_TYPE.DAY) {
    return date.startOf('day');
  }
  if (type === OA_PLAN_TYPE.WEEK) {
    const dayOfWeek = date.day();
    return date
      .subtract(dayOfWeek === 0 ? 6 : dayOfWeek - 1, 'day')
      .startOf('day');
  }
  return date.startOf('month');
}

/** 切换计划类型 */
async function handleTypeChange() {
  // 切换类型后重置统计日期，重新归一统计周期
  await gridApi.formApi.setFieldValue(
    'periodDate',
    dayjs().format('YYYY-MM-DD'),
  );
  await gridApi.formApi.submit();
}

/** 选择统计日期 */
async function handlePeriodDateChange(date: unknown) {
  const values = await gridApi.formApi.getValues();
  // 周计划归一到周一、月计划归一到月初展示
  const beginTime = getPeriodBeginTime(
    dayjs(date as string),
    Number(values.type),
  );
  await gridApi.formApi.setFieldValue(
    'periodDate',
    beginTime.format('YYYY-MM-DD'),
  );
  await gridApi.formApi.submit();
}

/** 切换上一个或下一个统计周期 */
async function handlePeriodChange(step: number) {
  const values = await gridApi.formApi.getValues();
  let unit: 'day' | 'month' | 'week' = 'month';
  if (Number(values.type) === OA_PLAN_TYPE.DAY) {
    unit = 'day';
  } else if (Number(values.type) === OA_PLAN_TYPE.WEEK) {
    unit = 'week';
  }
  await gridApi.formApi.setFieldValue(
    'periodDate',
    dayjs(values.periodDate as string)
      .add(step, unit)
      .format('YYYY-MM-DD'),
  );
  await gridApi.formApi.submit();
}

/** 打开点评表单 */
function handleComment(row: OaPlanReportRespVO) {
  commentFormModalApi.setData({ id: row.planId }).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema({
      onTypeChange: handleTypeChange,
      onPeriodDateChange: handlePeriodDateChange,
    }),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          const type = Number(formValues?.type ?? OA_PLAN_TYPE.DAY);
          const beginTime = getPeriodBeginTime(
            dayjs((formValues?.periodDate as string) || undefined),
            type,
          );
          let endTime = beginTime.endOf('month');
          if (type === OA_PLAN_TYPE.DAY) {
            endTime = beginTime;
          } else if (type === OA_PLAN_TYPE.WEEK) {
            endTime = beginTime.add(6, 'day');
          }
          return await getPlanReportPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            userName: formValues?.userName,
            type,
            // 查询时间覆盖整个自然周期，从开始日 00:00:00.000 到结束日 23:59:59.999
            createTime: [
              formatDateWithPattern(
                beginTime.startOf('day'),
                'YYYY-MM-DD HH:mm:ss.SSS',
              ),
              formatDateWithPattern(
                endTime.endOf('day'),
                'YYYY-MM-DD HH:mm:ss.SSS',
              ),
            ],
          });
        },
      },
    },
    rowConfig: {
      keyField: 'userId',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<OaPlanReportRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【协作】日程、任务、计划与汇报"
        url="https://doc.iocoder.cn/oa/collaboration/work/"
      />
    </template>

    <CommentFormModal @success="handleRefresh" />

    <Grid table-title="工作计划报表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '上一周期',
              onClick: handlePeriodChange.bind(null, -1),
            },
            {
              label: '下一周期',
              onClick: handlePeriodChange.bind(null, 1),
            },
          ]"
        />
      </template>
      <template #planInfo="{ row }">
        <template v-if="row.planId">
          <div class="font-medium">
            <span v-if="row.label">【{{ row.label }}】</span>{{ row.title }}
          </div>
          <div class="mt-1 whitespace-pre-line text-[13px] text-gray-500">
            {{ row.content }}
          </div>
          <div v-if="row.fileUrls?.length" class="mt-1">
            <ElLink
              v-for="(fileUrl, index) in row.fileUrls"
              :key="fileUrl"
              :href="fileUrl"
              class="!mr-2.5"
              target="_blank"
              type="primary"
            >
              附件 {{ index + 1 }}
            </ElLink>
          </div>
        </template>
        <span v-else class="text-gray-400">未提交</span>
      </template>
      <template #statusTag="{ row }">
        <DictTag
          v-if="row.planId"
          :type="DICT_TYPE.OA_PLAN_STATUS"
          :value="row.status"
        />
      </template>
      <template #commentText="{ row }">
        <div class="whitespace-pre-line">{{ row.comment }}</div>
      </template>
      <template #actions="{ row }">
        <TableAction
          v-if="row.planId"
          :actions="[
            {
              label: '点评',
              type: 'primary',
              link: true,
              auth: ['oa:plan:comment'],
              onClick: handleComment.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
