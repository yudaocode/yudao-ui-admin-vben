<!-- 产品单位导入弹窗 -->
<script lang="ts" setup>
import type { ErpImportRespVO } from '#/api/erp/product/unit';

import {
  importProductUnit,
  importProductUnitTemplate,
} from '#/api/erp/product/unit';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';

const emit = defineEmits<{ success: [] }>();

/** 拼接产品单位导入结果：新增、更新的名称，失败原因最多展示 10 条 */
function formatResult(result: ErpImportRespVO) {
  return formatExcelImportSummary(result, 10);
}
</script>

<template>
  <ExcelImportForm
    title="产品单位导入"
    file-label="导入文件"
    :import-api="importProductUnit"
    :template-api="importProductUnitTemplate"
    template-file-name="产品单位导入模板.xls"
    update-support-text="是否更新已经存在的产品单位数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
