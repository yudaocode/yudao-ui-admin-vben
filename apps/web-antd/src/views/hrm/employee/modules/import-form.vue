<script lang="ts" setup>
import type { HrmEmployeeApi } from '#/api/hrm/employee';

import { importEmployee, importEmployeeTemplate } from '#/api/hrm/employee';
import { ExcelImportForm } from '#/components/excel-import-form';

import { useImportFormSchema } from '../data';

defineOptions({ name: 'HrmEmployeeImportForm' });

const emit = defineEmits<{ success: [] }>();

/** 导入员工档案：按所选策略处理重复员工 */
function handleImport(
  file: File,
  _updateSupport: boolean,
  values: Record<string, any>,
) {
  return importEmployee(file, values.duplicateStrategy);
}

/** 拼接员工档案导入结果：新增、更新、跳过和失败的人数 */
function formatResult(result: HrmEmployeeApi.ImportResp) {
  return `新增 ${result.createJobNumbers.length} 人；更新 ${result.updateJobNumbers.length} 人；跳过 ${result.skipJobNumbers.length} 人；失败 ${Object.keys(result.failureJobNumbers).length} 人`;
}
</script>

<template>
  <ExcelImportForm
    title="员工档案导入"
    :schema="useImportFormSchema()"
    :import-api="handleImport"
    :template-api="importEmployeeTemplate"
    template-file-name="员工档案导入模板.xlsx"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
