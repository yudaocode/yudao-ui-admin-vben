<!-- AI 请求日志列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiRequestLogRespVO } from '#/api/ai1/request-log';

import { ref } from 'vue';

import { DocAlert, Page, useVbenDrawer } from '@vben/common-ui';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getRequestLogPage } from '#/api/ai1/request-log';
import { $t } from '#/locales';

import { useGridColumns, useGridFormSchema } from './data';
import Detail from './modules/detail.vue';
import Statistics from './modules/statistics.vue';

defineOptions({ name: 'AiRequestLog' });

const [DetailDrawer, detailDrawerApi] = useVbenDrawer({
  connectedComponent: Detail,
  destroyOnClose: true,
});

const statisticsRef = ref<InstanceType<typeof Statistics>>();

/** 查看请求日志详情 */
function handleDetail(row: AiRequestLogRespVO) {
  detailDrawerApi.setData({ id: row.id }).open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          // 统计与分页使用同一份筛选条件
          const params = { ...formValues };
          gridApi.formApi?.setState({
            commonConfig: { disabled: true },
            resetButtonOptions: { disabled: true },
            submitButtonOptions: { disabled: true, loading: true },
          });
          try {
            const [pageResult] = await Promise.allSettled([
              getRequestLogPage({
                pageNo: page.currentPage,
                pageSize: page.pageSize,
                ...params,
              }),
              statisticsRef.value?.getStatistics(params),
            ]);
            if (pageResult.status === 'fulfilled') {
              return pageResult.value;
            }
            throw pageResult.reason;
          } finally {
            gridApi.formApi?.setState({
              commonConfig: { disabled: false },
              resetButtonOptions: { disabled: false },
              submitButtonOptions: { disabled: false, loading: false },
            });
          }
        },
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<AiRequestLogRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
      <DocAlert
        title="AI 请求日志"
        url="https://doc.iocoder.cn/ai/model-config/#_5-1-请求日志"
      />
    </template>

    <DetailDrawer />
    <div class="flex h-full flex-col">
      <!-- 统计 -->
      <Statistics ref="statisticsRef" />

      <!-- 列表 -->
      <div class="min-h-0 flex-1">
        <Grid table-title="AI 请求日志列表">
          <template #actions="{ row }">
            <TableAction
              :actions="[
                {
                  label: $t('common.detail'),
                  type: 'primary',
                  link: true,
                  icon: ACTION_ICON.VIEW,
                  auth: ['ai1:request-log:query'],
                  onClick: handleDetail.bind(null, row),
                },
              ]"
            />
          </template>
        </Grid>
      </div>
    </div>
  </Page>
</template>
