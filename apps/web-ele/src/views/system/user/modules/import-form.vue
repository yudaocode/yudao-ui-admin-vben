<script lang="ts" setup>
import { alert, useVbenModal } from '@vben/common-ui';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElMessage, ElUpload } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { importUser, importUserTemplate } from '#/api/system/user';

import { useImportFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    formItemClass: 'col-span-2',
    labelWidth: 120,
  },
  layout: 'horizontal',
  schema: useImportFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      // 提交请求
      const data = await formApi.getValues();
      const result = await importUser(data.file, data.updateSupport);
      const text = [
        `新增成功数量：${result.createUsernames.length}；${result.createUsernames.join('、')}`,
        `更新成功数量：${result.updateUsernames.length}；${result.updateUsernames.join('、')}`,
        `导入失败数量：${Object.keys(result.failureUsernames).length}；${Object.entries(
          result.failureUsernames,
        )
          .map(([username, reason]) => `${username}：${reason}`)
          .join('；')}`,
      ].join('\n');
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      await alert(text, '导入结果');
    } finally {
      modalApi.unlock();
    }
  },
});

/** 文件改变时 */
function handleChange(file: any) {
  if (file.raw) {
    formApi.setFieldValue('file', file.raw);
  }
}

/** 移除文件 */
function handleRemove() {
  formApi.setFieldValue('file', undefined);
}

/** 超出文件数量 */
function handleExceed() {
  ElMessage.warning('只能选择一个文件，请先移除已选文件');
}

/** 下载用户导入模板 */
async function handleDownload() {
  const data = await importUserTemplate();
  downloadFileFromBlobPart({ fileName: '用户导入模板.xls', source: data });
}
</script>

<template>
  <Modal title="导入用户" class="w-1/3">
    <Form class="mx-4">
      <template #file>
        <div class="w-full">
          <ElUpload
            :limit="1"
            accept=".xls,.xlsx"
            :on-change="handleChange"
            :on-remove="handleRemove"
            :on-exceed="handleExceed"
            :auto-upload="false"
          >
            <ElButton type="primary"> 选择 Excel 文件 </ElButton>
          </ElUpload>
        </div>
      </template>
    </Form>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <ElButton @click="handleDownload"> 下载导入模板 </ElButton>
      </div>
    </template>
  </Modal>
</template>
