<script lang="ts" setup>
import type { MesDvMachineryImportRespVO } from '#/api/mes/dv/machinery';

import {
  importMachinery,
  importMachineryTemplate,
} from '#/api/mes/dv/machinery';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

/** 拼接设备导入结果：新增、更新和失败的设备编码 */
function formatResult(result: MesDvMachineryImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createCodes,
    updateNames: result.updateCodes,
    failureNames: result.failureCodes,
  });
}
</script>

<template>
  <ExcelImportForm
    :title="$t('ui.actionTitle.import', ['设备'])"
    file-label="设备数据"
    :import-api="importMachinery"
    :template-api="importMachineryTemplate"
    template-file-name="设备导入模板.xls"
    update-support-text="是否更新已经存在的设备数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
