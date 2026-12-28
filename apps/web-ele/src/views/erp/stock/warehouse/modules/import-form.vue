<!-- 仓库导入弹窗 -->
<script lang="ts" setup>
import type { ErpImportRespVO } from '#/api/erp/stock/warehouse';

import {
  importWarehouse,
  importWarehouseTemplate,
} from '#/api/erp/stock/warehouse';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';

const emit = defineEmits<{ success: [] }>();

/** 拼接仓库导入结果：新增、更新的名称，失败原因最多展示 10 条 */
function formatResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10);
}
</script>

<template>
  <ExcelImportForm
    title="仓库导入"
    file-label="导入文件"
    :import-api="importWarehouse"
    :template-api="importWarehouseTemplate"
    template-file-name="仓库导入模板.xls"
    update-support-text="是否更新已经存在的仓库数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
