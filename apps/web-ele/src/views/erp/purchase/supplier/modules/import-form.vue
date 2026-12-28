<!-- 供应商导入弹窗 -->
<script lang="ts" setup>
import type { ErpImportRespVO } from '#/api/erp/purchase/supplier';

import {
  importSupplier,
  importSupplierTemplate,
} from '#/api/erp/purchase/supplier';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';

const emit = defineEmits<{ success: [] }>();

/** 拼接供应商导入结果：新增、更新的名称，失败原因最多展示 10 条 */
function formatResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10);
}
</script>

<template>
  <ExcelImportForm
    title="供应商导入"
    file-label="导入文件"
    :import-api="importSupplier"
    :template-api="importSupplierTemplate"
    template-file-name="供应商导入模板.xls"
    update-support-text="是否更新已经存在的供应商数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
