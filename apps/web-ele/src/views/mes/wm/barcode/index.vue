<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { MesWmBarcodeApi } from '#/api/mes/wm/barcode';

import { ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page, useVbenModal } from '@vben/common-ui';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElLoading, ElMessage } from 'element-plus';

import { ACTION_ICON, TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import {
  deleteBarcode,
  exportBarcode,
  getBarcodePage,
} from '#/api/mes/wm/barcode';
import { $t } from '#/locales';
import BizPrintDialog from '#/views/report/ajreport/print/components/biz-print-dialog.vue';

import { Barcode, BarcodeDetail } from './components';
import { buildBarcodePrintData } from './components/print-data';
import { useGridColumns, useGridFormSchema } from './data';
import Form from './modules/form.vue';

const router = useRouter();

const [FormModal, formModalApi] = useVbenModal({
  connectedComponent: Form,
  destroyOnClose: true,
});

const barcodeDetailRef = ref<InstanceType<typeof BarcodeDetail>>();

const templatePrintRef = ref<InstanceType<typeof BizPrintDialog>>();

const checkedIds = ref<number[]>([]);
const checkedRows = ref<MesWmBarcodeApi.Barcode[]>([]);
function handleRowCheckboxChange({
  records,
}: {
  records: MesWmBarcodeApi.Barcode[];
}) {
  checkedIds.value = records.map((item) => item.id!);
  checkedRows.value = records;
}

/** 刷新表格 */
function handleRefresh() {
  gridApi.query();
}

/** 创建条码 */
function handleCreate() {
  formModalApi.setData(null).open();
}

/** 编辑条码 */
function handleEdit(row: MesWmBarcodeApi.Barcode) {
  formModalApi.setData(row).open();
}

/** 删除条码 */
async function handleDelete(row: MesWmBarcodeApi.Barcode) {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [row.bizName || row.bizCode || '']),
  });
  try {
    await deleteBarcode(row.id!);
    ElMessage.success(
      $t('ui.actionMessage.deleteSuccess', [row.bizName || row.bizCode || '']),
    );
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 批量删除条码 */
async function handleDeleteBatch() {
  const loadingInstance = ElLoading.service({
    text: $t('ui.actionMessage.deleting', [`${checkedIds.value.length} 条`]),
  });
  try {
    await Promise.all(checkedIds.value.map((id) => deleteBarcode(id)));
    ElMessage.success($t('ui.actionMessage.deleteSuccess', ['']));
    checkedIds.value = [];
    checkedRows.value = [];
    handleRefresh();
  } finally {
    loadingInstance.close();
  }
}

/** 查看条码 */
function handleView(row: MesWmBarcodeApi.Barcode) {
  barcodeDetailRef.value?.open(row);
}

/**
 * 模板打印：只用勾选的已加载行（跳过尚无条码内容的行），不重新读取条码。
 * 按条码配置绑定的打印模板编码批量打印，要求勾选行绑定同一个模板编码
 */
function handleTemplatePrint() {
  const rows = checkedRows.value.filter((row) => row.content);
  if (rows.length === 0) {
    ElMessage.warning('勾选的条码都没有条码内容，无法打印');
    return;
  }
  // 校验绑定：有未绑定的行，或绑定了不同模板，都不批量打印
  const codes = new Set(rows.map((row) => row.printTemplateCode || ''));
  if (codes.has('')) {
    ElMessage.warning(
      '勾选的条码中有业务类型未在条码配置中绑定打印模板，无法批量模板打印；可在条码配置中绑定模板，或在「查看」中逐条打印',
    );
    return;
  }
  if (codes.size > 1) {
    ElMessage.warning(
      `勾选的条码绑定了不同的打印模板（${[...codes].join('、')}），请按业务类型分开勾选后再打印`,
    );
    return;
  }
  if (rows.length < checkedRows.value.length) {
    ElMessage.warning(
      `已跳过 ${checkedRows.value.length - rows.length} 条无条码内容的记录`,
    );
  }
  const printTime = new Date();
  templatePrintRef.value?.open(
    rows.map((row) => buildBarcodePrintData(row, printTime)),
    rows[0]!.printTemplateCode!,
  );
}

/** 跳转条码配置 */
function handleConfig() {
  router.push({ name: 'MesWmBarcodeConfig' });
}

/** 导出表格 */
async function handleExport() {
  const data = await exportBarcode(await gridApi.formApi.getValues());
  downloadFileFromBlobPart({ fileName: '条码清单.xls', source: data });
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
          return await getBarcodePage({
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
      height: 80,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<MesWmBarcodeApi.Barcode>,
  gridEvents: {
    checkboxAll: handleRowCheckboxChange,
    checkboxChange: handleRowCheckboxChange,
  },
});
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert
        title="【仓库】仓库与库区库位、条码赋码、SN码"
        url="https://doc.iocoder.cn/mes/wm/warehouse-setup/"
      />
    </template>

    <FormModal @success="handleRefresh" />
    <BarcodeDetail ref="barcodeDetailRef" />
    <!-- 模板打印（HiPrint 打印模板）：勾选的已加载行 -->
    <BizPrintDialog ref="templatePrintRef" title="MES 仓储条码" />

    <Grid table-title="条码列表">
      <template #toolbar-tools>
        <TableAction
          :actions="[
            {
              label: $t('ui.actionTitle.create', ['条码']),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: ['mes:wm-barcode:create'],
              onClick: handleCreate,
            },
            {
              label: $t('ui.actionTitle.deleteBatch'),
              type: 'danger',
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-barcode:delete'],
              disabled: checkedIds.length === 0,
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [
                  `${checkedIds.length} 条`,
                ]),
                confirm: handleDeleteBatch,
              },
            },
            {
              label: '条码设置',
              type: 'primary',
              auth: ['mes:wm-barcode-config:query'],
              onClick: handleConfig,
            },
            {
              label: '模板打印',
              type: 'primary',
              auth: ['mes:wm-barcode:query'],
              disabled: checkedRows.length === 0,
              onClick: handleTemplatePrint,
            },
            {
              label: $t('ui.actionTitle.export'),
              type: 'primary',
              icon: ACTION_ICON.DOWNLOAD,
              auth: ['mes:wm-barcode:export'],
              onClick: handleExport,
            },
          ]"
        />
      </template>
      <template #barcode="{ row }">
        <div v-if="row.content" class="flex justify-center">
          <Barcode
            :content="row.content"
            :format="row.format"
            :height="60"
            :width="140"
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
              auth: ['mes:wm-barcode:query'],
              onClick: handleView.bind(null, row),
            },
            {
              label: $t('common.edit'),
              type: 'primary',
              link: true,
              icon: ACTION_ICON.EDIT,
              auth: ['mes:wm-barcode:update'],
              onClick: handleEdit.bind(null, row),
            },
            {
              label: $t('common.delete'),
              type: 'danger',
              link: true,
              icon: ACTION_ICON.DELETE,
              auth: ['mes:wm-barcode:delete'],
              popConfirm: {
                title: $t('ui.actionMessage.deleteConfirm', [
                  row.bizName || row.bizCode || '',
                ]),
                confirm: handleDelete.bind(null, row),
              },
            },
          ]"
        />
      </template>
    </Grid>
  </Page>
</template>
