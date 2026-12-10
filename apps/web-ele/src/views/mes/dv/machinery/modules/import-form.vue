<script lang="ts" setup>
import type { UploadFile } from 'element-plus';

import type { MesDvMachineryImportRespVO } from '#/api/mes/dv/machinery';

import { useVbenModal } from '@vben/common-ui';
import { downloadFileFromBlobPart } from '@vben/utils';

import { ElButton, ElMessage, ElUpload } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  importMachinery,
  importMachineryTemplate,
} from '#/api/mes/dv/machinery';
import { $t } from '#/locales';

import { useImportFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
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
    const data = await formApi.getValues();
    try {
      // 提交请求
      const result = await importMachinery(data.file, data.updateSupport);
      const importData = result as MesDvMachineryImportRespVO;
      let text = `上传成功数量：${importData.createCodes?.length || 0}；`;
      text += `更新成功数量：${importData.updateCodes?.length || 0}；`;
      text += `更新失败数量：${Object.keys(importData.failureCodes || {}).length}；`;
      ElMessage.info(text);
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
});

/** 上传前 */
function handleChange(file: UploadFile) {
  formApi.setFieldValue('file', file.raw);
}

function handleRemove() {
  formApi.setFieldValue('file', undefined);
}

function handleExceed() {
  ElMessage.warning('最多只能选择一个文件，请移除后重新选择');
}

/** 下载模版 */
async function handleDownload() {
  const data = await importMachineryTemplate();
  downloadFileFromBlobPart({ fileName: '设备导入模板.xls', source: data });
}
</script>

<template>
  <Modal :title="$t('ui.actionTitle.import', ['设备'])" class="w-1/3">
    <Form class="mx-4">
      <template #file>
        <div class="w-full">
          <ElUpload
            :auto-upload="false"
            :on-change="handleChange"
            :on-remove="handleRemove"
            :on-exceed="handleExceed"
            :limit="1"
            accept=".xls,.xlsx"
          >
            <ElButton type="primary">选择 Excel 文件</ElButton>
          </ElUpload>
        </div>
      </template>
    </Form>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <ElButton @click="handleDownload">下载导入模板</ElButton>
      </div>
    </template>
  </Modal>
</template>
