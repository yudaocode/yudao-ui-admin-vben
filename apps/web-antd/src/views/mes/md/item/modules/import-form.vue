<script lang="ts" setup>
import type { MesMdItemImportRespVO } from '#/api/mes/md/item';

import { importItem, importItemTemplate } from '#/api/mes/md/item';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

/** 拼接物料导入结果：新增、更新和失败的物料编码 */
function formatResult(result: MesMdItemImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createCodes,
    updateNames: result.updateCodes,
    failureNames: result.failureCodes,
  });
}
</script>

<template>
  <ExcelImportForm
    :title="$t('ui.actionTitle.import', ['物料'])"
    file-label="物料数据"
    :import-api="importItem"
    :template-api="importItemTemplate"
    template-file-name="物料导入模板.xls"
    update-support-text="是否更新已经存在的物料数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
