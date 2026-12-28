<script lang="ts" setup>
import type { MesMdClientImportRespVO } from '#/api/mes/md/client';

import { importClient, importClientTemplate } from '#/api/mes/md/client';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

/** 拼接客户导入结果：新增、更新和失败的客户编码 */
function formatResult(result: MesMdClientImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createCodes,
    updateNames: result.updateCodes,
    failureNames: result.failureCodes,
  });
}
</script>

<template>
  <ExcelImportForm
    :title="$t('ui.actionTitle.import', ['客户'])"
    file-label="客户数据"
    :import-api="importClient"
    :template-api="importClientTemplate"
    template-file-name="客户导入模板.xls"
    update-support-text="是否更新已经存在的客户数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
