<script lang="ts" setup>
import type { HrmEmployeeImportRespVO } from '#/api/hrm/employee';

import { importEmployee, importEmployeeTemplate } from '#/api/hrm/employee';
import {
  ExcelImportForm,
  formatExcelImportFailures,
} from '#/components/excel-import-form';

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

/** 拼接员工档案导入结果：新增、更新、跳过和失败的工号，各占一行 */
function formatResult(result: HrmEmployeeImportRespVO) {
  const joinNames = (names: string[]) =>
    names.map((name) => `< ${name} >`).join('');
  let text = `上传成功数量：${result.createJobNumbers.length};`;
  text += joinNames(result.createJobNumbers);
  text += `\n更新成功数量：${result.updateJobNumbers.length};`;
  text += joinNames(result.updateJobNumbers);
  text += `\n跳过数量：${result.skipJobNumbers.length};`;
  text += joinNames(result.skipJobNumbers);
  text += `\n更新失败数量：${Object.keys(result.failureJobNumbers).length};`;
  return text + formatExcelImportFailures(result.failureJobNumbers);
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
