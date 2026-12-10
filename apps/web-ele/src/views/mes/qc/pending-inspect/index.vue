<!-- 待检任务列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesQcIpqcRespVO } from '#/api/mes/qc/ipqc';
import type { MesQcIqcRespVO } from '#/api/mes/qc/iqc';
import type { MesQcOqcRespVO } from '#/api/mes/qc/oqc';
import type { MesQcPendingInspectRespVO } from '#/api/mes/qc/pending-inspect';
import type { MesQcRqcRespVO } from '#/api/mes/qc/rqc';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { MesQcTypeEnum } from '@vben/constants';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getPendingInspectPage } from '#/api/mes/qc/pending-inspect';

import { QcIpqcForm } from '../ipqc/components';
import { QcIqcForm } from '../iqc/components';
import { QcOqcForm } from '../oqc/components';
import { QcRqcForm } from '../rqc/components';
import { useGridColumns, useGridFormSchema } from './data';

const [IqcFormModal, iqcFormModalApi] = useVbenModal({
  connectedComponent: QcIqcForm,
  destroyOnClose: true,
});
const [IpqcFormModal, ipqcFormModalApi] = useVbenModal({
  connectedComponent: QcIpqcForm,
  destroyOnClose: true,
});
const [OqcFormModal, oqcFormModalApi] = useVbenModal({
  connectedComponent: QcOqcForm,
  destroyOnClose: true,
});
const [RqcFormModal, rqcFormModalApi] = useVbenModal({
  connectedComponent: QcRqcForm,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 新增来料检验单（IQC） */
function handleCreateIqc(row: MesQcPendingInspectRespVO) {
  const prefill: Partial<MesQcIqcRespVO> = {
    itemId: row.itemId,
    name: `${row.sourceDocCode} 来料检验单`,
    receivedQuantity: row.quantity,
    receiveDate: row.recordTime,
    sourceDocCode: row.sourceDocCode,
    sourceDocId: row.sourceDocId,
    sourceDocType: row.sourceDocType,
    sourceLineId: row.sourceLineId,
    vendorId: row.vendorId,
  };
  iqcFormModalApi.setData({ formType: 'create', prefill }).open();
}

/** 新增过程检验单（IPQC） */
function handleCreateIpqc(row: MesQcPendingInspectRespVO) {
  const prefill: Partial<MesQcIpqcRespVO> = {
    checkQuantity: row.quantity,
    inspectDate: row.recordTime,
    itemId: row.itemId,
    name: `${row.sourceDocCode} 过程检验单`,
    sourceDocCode: row.sourceDocCode,
    sourceDocId: row.sourceDocId,
    sourceDocType: row.sourceDocType,
    sourceLineId: row.sourceLineId,
    taskId: row.taskId,
    workOrderId: row.workOrderId,
    workstationId: row.workstationId,
  };
  ipqcFormModalApi.setData({ formType: 'create', prefill }).open();
}

/** 新增出货检验单（OQC） */
function handleCreateOqc(row: MesQcPendingInspectRespVO) {
  const prefill: Partial<MesQcOqcRespVO> = {
    clientId: row.clientId,
    itemId: row.itemId,
    name: `${row.sourceDocCode} 出货检验单`,
    outDate: row.recordTime,
    outQuantity: row.quantity,
    sourceDocCode: row.sourceDocCode,
    sourceDocId: row.sourceDocId,
    sourceDocType: row.sourceDocType,
    sourceLineId: row.sourceLineId,
  };
  oqcFormModalApi.setData({ formType: 'create', prefill }).open();
}

/** 新增退货检验单（RQC） */
function handleCreateRqc(row: MesQcPendingInspectRespVO) {
  const prefill: Partial<MesQcRqcRespVO> = {
    checkQuantity: row.quantity,
    inspectDate: row.recordTime,
    itemId: row.itemId,
    name: `${row.sourceDocCode} 退料检验单`,
    sourceDocCode: row.sourceDocCode,
    sourceDocId: row.sourceDocId,
    sourceDocType: row.sourceDocType,
    sourceLineId: row.sourceLineId,
  };
  rqcFormModalApi.setData({ formType: 'create', prefill }).open();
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
          return await getPendingInspectPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    rowConfig: {
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<MesQcPendingInspectRespVO>,
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【质量】待检任务、检验结果、缺陷记录"
        url="https://doc.iocoder.cn/mes/qc/pending-inspect/"
      />
    </template>

    <Grid table-title="待检任务列表">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '来料检验',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.ADD,
              auth: ['mes:qc-iqc:create'],
              ifShow: row.qcType === MesQcTypeEnum.IQC,
              onClick: handleCreateIqc.bind(null, row),
            },
            {
              label: '过程检验',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.ADD,
              auth: ['mes:qc-ipqc:create'],
              ifShow: row.qcType === MesQcTypeEnum.IPQC,
              onClick: handleCreateIpqc.bind(null, row),
            },
            {
              label: '出货检验',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.ADD,
              auth: ['mes:qc-oqc:create'],
              ifShow: row.qcType === MesQcTypeEnum.OQC,
              onClick: handleCreateOqc.bind(null, row),
            },
            {
              label: '退料检验',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.ADD,
              auth: ['mes:qc-rqc:create'],
              ifShow: row.qcType === MesQcTypeEnum.RQC,
              onClick: handleCreateRqc.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 表单弹窗 -->
    <IqcFormModal @success="handleRefresh" />
    <IpqcFormModal @success="handleRefresh" />
    <OqcFormModal @success="handleRefresh" />
    <RqcFormModal @success="handleRefresh" />
  </Page>
</template>
