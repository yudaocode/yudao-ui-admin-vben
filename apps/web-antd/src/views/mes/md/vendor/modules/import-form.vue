<script lang="ts" setup>
import type { MesMdVendorImportRespVO } from '#/api/mes/md/vendor';

import { importVendor, importVendorTemplate } from '#/api/mes/md/vendor';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

/** 拼接供应商导入结果：新增、更新和失败的供应商编码 */
function formatResult(result: MesMdVendorImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createCodes,
    updateNames: result.updateCodes,
    failureNames: result.failureCodes,
  });
}
</script>

<template>
  <ExcelImportForm
    :title="$t('ui.actionTitle.import', ['供应商'])"
    file-label="供应商数据"
    :import-api="importVendor"
    :template-api="importVendorTemplate"
    template-file-name="供应商导入模板.xls"
    update-support-text="是否更新已经存在的供应商数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
