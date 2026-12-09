<!-- 请假申请列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { BpmOALeaveRespVO } from '#/api/bpm/oa/leave';

import { onActivated } from 'vue';

import { DocAlert, Page, prompt } from '@vben/common-ui';
import { BpmProcessInstanceStatus } from '@vben/constants';

import { ElInput, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getLeavePage } from '#/api/bpm/oa/leave';
import { cancelProcessInstanceByStartUser } from '#/api/bpm/process-instance';
import { $t } from '#/locales';
import { router } from '#/router';

import { useGridColumns, useGridFormSchema } from './data';

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 发起请假 */
function handleCreate() {
  router.push({
    name: 'OALeaveCreate',
    query: {
      formType: 'create',
    },
  });
}

/** 重新发起请假 */
function handleReCreate(row: BpmOALeaveRespVO) {
  router.push({
    name: 'OALeaveCreate',
    query: {
      id: row.id,
    },
  });
}

/** 取消请假 */
function handleCancel(row: BpmOALeaveRespVO) {
  prompt({
    title: '取消流程',
    content: '请输入取消原因',
    component: ElInput,
    componentProps: {
      placeholder: '请输入取消原因',
      clearable: true,
      type: 'textarea',
      rows: 2,
    },
    modelPropName: 'modelValue',
    async beforeClose(scope) {
      if (!scope.isConfirm) {
        return;
      }
      if (!scope.value) {
        ElMessage.error('请输入取消原因');
        return false;
      }
      const hideLoading = ElMessage({
        type: 'info',
        message: '正在取消中...',
        duration: 0,
      });
      try {
        await cancelProcessInstanceByStartUser(
          row.processInstanceId,
          scope.value,
        );
        ElMessage.success('取消成功');
        handleRefresh();
      } catch {
        return false;
      } finally {
        hideLoading.close();
      }
    },
  });
}

/** 查看请假详情 */
function handleDetail(row: BpmOALeaveRespVO) {
  router.push({
    name: 'OALeaveDetail',
    query: { id: row.id },
  });
}

/** 查看审批进度 */
function handleProgress(row: BpmOALeaveRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: { id: row.processInstanceId },
  });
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
          return await getLeavePage({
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
  } as VxeTableGridOptions<BpmOALeaveRespVO>,
});

/** 激活时刷新列表 */
onActivated(() => {
  handleRefresh();
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="审批接入（业务表单）"
        url="https://doc.iocoder.cn/bpm/use-business-form/"
      />
    </template>

    <Grid table-title="请假列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: '发起请假',
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['bpm:oa-leave:create'],
              onClick: handleCreate,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: $t('common.detail'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['bpm:oa-leave:query'],
              onClick: handleDetail.bind(null, row),
            },
            {
              label: '审批进度',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              auth: ['bpm:oa-leave:query'],
              onClick: handleProgress.bind(null, row),
            },
            {
              label: '取消',
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              ifShow: row.status === BpmProcessInstanceStatus.RUNNING,
              auth: ['bpm:process-instance:cancel'],
              onClick: handleCancel.bind(null, row),
            },
            {
              label: '重新发起',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.ADD,
              ifShow: row.status !== BpmProcessInstanceStatus.RUNNING,
              auth: ['bpm:oa-leave:create'],
              onClick: handleReCreate.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
