<script lang="ts" setup>
import type { CrmCustomerImportRespVO } from '#/api/crm/customer';

import { importCustomer, importCustomerTemplate } from '#/api/crm/customer';
import {
  ExcelImportForm,
  formatExcelImportSummary,
} from '#/components/excel-import-form';

import { useImportFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

/** 导入客户：附带所选负责人 */
function handleImport(
  file: File,
  updateSupport: boolean,
  values: Record<string, any>,
) {
  return importCustomer({
    file,
    updateSupport,
    ownerUserId: values.ownerUserId,
  });
}

/** 拼接客户导入结果：新增、更新和失败的客户名 */
function formatResult(result: CrmCustomerImportRespVO) {
  return formatExcelImportSummary({
    createNames: result.createCustomerNames,
    updateNames: result.updateCustomerNames,
    failureNames: result.failureCustomerNames,
  });
}
</script>

<template>
  <ExcelImportForm
    title="客户导入"
    file-label="客户数据"
    :schema="useImportFormSchema()"
    :import-api="handleImport"
    :template-api="importCustomerTemplate"
    template-file-name="客户导入模板.xls"
    update-support-text="是否更新已经存在的客户数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
