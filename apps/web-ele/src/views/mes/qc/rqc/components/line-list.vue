<!-- 退货检验单检验项列表 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesQcRqcLineRespVO } from '#/api/mes/qc/rqc/line';

import { useVbenModal } from '@vben/common-ui';
import { MesQcTypeEnum } from '@vben/constants';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getRqcLinePage } from '#/api/mes/qc/rqc/line';

import { DefectRecordInlineList } from '../../defect-record/components';
import { useLineGridColumns } from '../data';

const props = defineProps<{
  formType?: FormType;
  rqcId: number;
}>();

const emit = defineEmits<{ refresh: [] }>();

const [DefectModal, defectModalApi] = useVbenModal({
  connectedComponent: DefectRecordInlineList,
  destroyOnClose: true,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 缺陷记录变更后，刷新本表格并通知父组件刷新主表统计 */
function handleDefectChanged() {
  handleRefresh();
  emit('refresh');
}

/** 打开缺陷记录弹窗 */
function handleOpenDefect(row: MesQcRqcLineRespVO) {
  defectModalApi
    .setData({
      formType: props.formType,
      lineId: row.id,
      qcId: props.rqcId,
      qcType: MesQcTypeEnum.RQC,
    })
    .open();
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useLineGridColumns(),
    height: 360,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }) => {
          if (!props.rqcId) {
            return {
              list: [],
              total: 0,
            };
          }
          return await getRqcLinePage({
            rqcId: props.rqcId,
            pageNo: page.currentPage,
            pageSize: page.pageSize,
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
  } as VxeTableGridOptions<MesQcRqcLineRespVO>,
});
</script>

<template>
  <div>
    <Grid table-title="检验项">
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: '缺陷列表',
              type: 'primary',
              link: true,
              icon: ACTION_ICON.VIEW,
              onClick: handleOpenDefect.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>

    <!-- 缺陷记录弹窗 -->
    <DefectModal @success="handleDefectChanged" />
  </div>
</template>
