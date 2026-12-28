<!-- 产品导入弹窗 -->
<script lang="ts" setup>
import type { ErpImportRespVO } from '#/api/erp/product/product';

import {
  importProduct,
  importProductTemplate,
} from '#/api/erp/product/product';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';

const emit = defineEmits<{ success: [] }>();

/** 拼接产品导入结果：新增、更新的名称，失败原因最多展示 10 条 */
function formatResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10);
}
</script>

<template>
  <ExcelImportForm
    title="产品导入"
    file-label="导入文件"
    :import-api="importProduct"
    :template-api="importProductTemplate"
    template-file-name="产品导入模板.xls"
    update-support-text="是否更新已经存在的产品数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
