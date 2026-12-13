<!-- 库存盘点明细导入弹窗：只解析明细，由表单追加到明细列表 -->
<script lang="ts" setup>
import type { ErpImportRespVO } from '#/api/erp/stock/check';

import {
  importStockCheckItem,
  importStockCheckItemTemplate,
} from '#/api/erp/stock/check';
import {
  ExcelImportForm,
  formatExcelImportFailures,
} from '#/components/excel-import-form';

const emit = defineEmits<{ success: [result: ErpImportRespVO] }>();

/** 拼接库存盘点明细导入结果：成功解析的明细数量，失败原因最多展示 10 条 */
function formatResult(result: ErpImportRespVO) {
  const failureCount = Object.keys(result.failureNames).length;
  return `成功解析明细：${result.rows.length} 条；\n失败数量：${failureCount} 条;${formatExcelImportFailures(result.failureNames, 10)}`;
}
</script>

<template>
  <ExcelImportForm
    title="库存盘点明细导入"
    file-label="导入文件"
    :import-api="importStockCheckItem"
    :template-api="importStockCheckItemTemplate"
    template-file-name="库存盘点单明细导入模板.xls"
    :format-result="formatResult"
    @success="emit('success', $event)"
  />
</template>
