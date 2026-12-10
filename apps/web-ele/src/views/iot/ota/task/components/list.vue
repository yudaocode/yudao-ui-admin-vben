<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { IotOtaTaskRespVO } from '#/api/iot/ota/task';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IoTOtaTaskStatusEnum } from '@vben/constants';

import { ElInput, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { cancelOtaTask, getOtaTaskPage } from '#/api/iot/ota/task';
import { $t } from '#/locales';

import { useGridColumns } from '../data';
import OtaTaskDetail from './detail.vue';
import OtaTaskForm from './form.vue';

const props = defineProps<{
  firmwareId: number;
  productId: number;
}>();

const emit = defineEmits<{ success: [] }>();

const searchName = ref('');

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: OtaTaskForm,
  destroyOnClose: true,
});

const [DetailModal, detailModalApi] = useVbenModal({
  connectedComponent: OtaTaskDetail,
  destroyOnClose: true,
});

/** 刷新列表 */
async function handleRefresh() {
  await gridApi.query();
  emit('success');
}

/** 搜索升级任务 */
async function handleQuery() {
  await gridApi.reload();
}

/** 新增升级任务 */
function handleForm() {
  formModalApi
    .setData({ firmwareId: props.firmwareId, productId: props.productId })
    .open();
}

/** 查看升级任务详情 */
function handleDetail(row: IotOtaTaskRespVO) {
  detailModalApi.setData({ id: row.id }).open();
}

/** 取消升级任务 */
async function handleCancel(row: IotOtaTaskRespVO) {
  await cancelOtaTask(row.id!);
  ElMessage.success('取消成功');
  await handleRefresh();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    maxHeight: 500,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          return await getOtaTaskPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            firmwareId: props.firmwareId,
            name: searchName.value || undefined,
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
    },
  } as VxeTableGridOptions<IotOtaTaskRespVO>,
});
</script>

<template>
  <div>
    <FormModal @success="handleRefresh" />
    <DetailModal @success="handleRefresh" />

    <Grid table-title="升级任务管理">
      <template #toolbar-tools>
        <div class="flex items-center gap-2">
          <ElInput
            v-model="searchName"
            placeholder="请输入任务名称"
            clearable
            style="width: 200px"
            @keyup.enter="handleQuery"
            @clear="handleQuery"
          />
          <TableAction
            :actions="[
              {
                label: $t('common.search'),
                type: 'default',
                icon: 'ant-design:search-outlined',
                onClick: handleQuery,
              },
              {
                label: $t('ui.actionTitle.create', ['升级任务']),
                type: 'primary',
                icon: ACTION_ICON.ADD,
                auth: ['iot:ota-task:create'],
                onClick: handleForm,
              },
            ]"
          />
        </div>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['iot:ota-task:query'],
              onClick: handleDetail.bind(null, row),
            },
            {
              label: $t('common.cancel'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['iot:ota-task:cancel'],
              ifShow: row.status === IoTOtaTaskStatusEnum.IN_PROGRESS.value,
              popConfirm: {
                title: '确认要取消该升级任务吗？',
                confirm: handleCancel.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </div>
</template>
