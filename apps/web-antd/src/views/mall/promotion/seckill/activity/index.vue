<!-- 秒杀活动列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { SeckillActivityRespVO } from '#/api/mall/promotion/seckill/seckill-activity';
import type { SeckillConfigRespVO } from '#/api/mall/promotion/seckill/seckill-config';

import { onMounted, shallowRef } from 'vue';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';

import { message, Tag } from 'ant-design-vue';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  closeSeckillActivity,
  deleteSeckillActivity,
  getSeckillActivityPage,
} from '#/api/mall/promotion/seckill/seckill-activity';
import { getSeckillConfigList } from '#/api/mall/promotion/seckill/seckill-config';
import { $t } from '#/locales';
import { formatConfigNames, formatTimeRange } from '#/views/mall/utils';

import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

defineOptions({ name: 'SeckillActivity' });

const configList = shallowRef<SeckillConfigRespVO[]>([]); // 秒杀时段列表

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增或编辑秒杀活动 */
function handleForm(id?: number) {
  formModalApi.setData({ id }).open();
}

/** 关闭秒杀活动 */
async function handleClose(row: SeckillActivityRespVO) {
  const hideLoading = message.loading({
    content: '活动关闭中...',
    duration: 0,
  });
  try {
    await closeSeckillActivity(row.id as number);
    message.success({
      content: '关闭成功',
    });
    handleRefresh();
  } finally {
    hideLoading();
  }
}

/** 删除秒杀活动 */
async function handleDelete(row: SeckillActivityRespVO) {
  const hideLoading = message.loading({
    content: $t('ui.actionMessage.deleting', [row.name]),
    duration: 0,
  });
  try {
    // 发起删除
    await deleteSeckillActivity(row.id as number);
    message.success({
      content: $t('ui.actionMessage.deleteSuccess', [row.name]),
    });
    // 刷新列表
    handleRefresh();
  } finally {
    hideLoading();
  }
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
          return await getSeckillActivityPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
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
  } as VxeTableGridOptions<SeckillActivityRespVO>,
});

/** 初始化 */
onMounted(async () => {
  // 获得秒杀时间段配置
  configList.value = await getSeckillConfigList();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【营销】秒杀活动"
        url="https://doc.iocoder.cn/mall/promotion-seckill/"
      />
    </template>

    <FormModal @success="handleRefresh" />
    <Grid table-title="秒杀活动列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['秒杀活动']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['promotion:seckill-activity:create'],
              onClick: () => handleForm(),
            },
          ]"
        />
      </template>

      <template #configIds="{ row }">
        <div class="flex flex-wrap gap-1">
          <Tag
            v-for="(configId, index) in row.configIds"
            :key="index"
            class="mr-1"
          >
            {{ formatConfigNames(configList, configId) }}
          </Tag>
        </div>
      </template>

      <template #timeRange="{ row }">
        {{ formatTimeRange(row.startTime, row.endTime) }}
      </template>

      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.edit'),
              type: 'link',
              icon: ACTION_ICON.EDIT,
              auth: ['promotion:seckill-activity:update'],
              onClick: () => handleForm(row.id),
            },
            {
              label: '关闭',
              type: 'link',
              danger: true,
              auth: ['promotion:seckill-activity:close'],
              ifShow: row.status === 0,
              popConfirm: {
                title: '确认关闭该秒杀活动吗？',
                confirm: handleClose.bind(null, row),
              },
            },
            {
              label: $t('common.delete'),
              type: 'link',
              danger: true,
              auth: ['promotion:seckill-activity:delete'],
              ifShow: row.status !== 0,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [row.name]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
