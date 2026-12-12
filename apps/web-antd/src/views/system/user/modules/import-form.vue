<script lang="ts" setup>
import type { UserImportRespVO } from '#/api/system/user';

import { importUser, importUserTemplate } from '#/api/system/user';
import { ExcelImportForm } from '#/components/excel-import-form';

const emit = defineEmits<{ success: [] }>();

/** 拼接用户导入结果：新增、更新和失败的用户名 */
function formatResult(result: UserImportRespVO) {
  return [
    `新增成功数量：${result.createUsernames.length}；${result.createUsernames.join('、')}`,
    `更新成功数量：${result.updateUsernames.length}；${result.updateUsernames.join('、')}`,
    `导入失败数量：${Object.keys(result.failureUsernames).length}；${Object.entries(
      result.failureUsernames,
    )
      .map(([username, reason]) => `${username}：${reason}`)
      .join('；')}`,
  ].join('\n');
}
</script>

<template>
  <ExcelImportForm
    title="导入用户"
    file-label="用户数据"
    :import-api="importUser"
    :template-api="importUserTemplate"
    template-file-name="用户导入模板.xls"
    update-support-text="是否更新已经存在的用户数据"
    :format-result="formatResult"
    @success="emit('success')"
  />
</template>
