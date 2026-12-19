<!-- 客户导入弹窗 -->
<script lang="ts" setup>
import type { ErpImportRespVO } from '#/api/erp/sale/customer';

import {
  importCustomer,
  importCustomerTemplate,
} from '#/api/erp/sale/customer';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';

const emit = defineEmits<{ success: [] }>();

/** 拼接客户导入结果：新增、更新的名称，失败原因最多展示 10 条 */
function formatResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10);
}
</script>

<template>
  <ExcelImportForm
    title="客户导入"
    file-label="导入文件"
    :import-api="importCustomer"
    :template-api="importCustomerTemplate"
    template-file-name="客户导入模板.xls"
    update-support-text="是否更新已经存在的客户数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
