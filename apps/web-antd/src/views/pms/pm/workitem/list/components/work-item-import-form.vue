<script lang="ts" setup>
import type { PmsWorkItemImportRespVO } from '#/api/pms/pm/workitem';

import { computed } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';

import {
  getWorkItemImportTemplate,
  importWorkItem,
} from '#/api/pms/pm/workitem';
import { ExcelImportForm } from '#/components/excel-import-form';

defineOptions({ name: 'PmsWorkItemImportForm' });

const props = defineProps<{
  projectId: number; // 项目编号
  workItemType: number; // 工作项类型
}>();
const emit = defineEmits<{ success: [] }>();

const workItemTypeName = computed(() =>
  getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, props.workItemType),
);

/** 导入工作项：按当前项目和工作项类型导入 */
function handleImport(file: File) {
  return importWorkItem(props.projectId, props.workItemType, file);
}

/** 拼接导入结果：成功数量、失败数量各占一行，失败原因每条一行 */
function formatResult(result: PmsWorkItemImportRespVO) {
  const failureEntries = Object.entries(result.failureReasons);
  let text = `导入成功数量：${result.successCount}`;
  text += `\n导入失败数量：${failureEntries.length}`;
  for (const [row, reason] of failureEntries) {
    text += `\n第 ${row} 行：${reason}`;
  }
  return text;
}
</script>

<template>
  <ExcelImportForm
    :title="`${workItemTypeName}导入`"
    file-label="工作项数据"
    file-tip="处理人填写用户编号，状态填写当前项目的状态名称；标签用逗号分隔。"
    :import-api="handleImport"
    :template-api="getWorkItemImportTemplate"
    template-file-name="工作项导入模板.xlsx"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
