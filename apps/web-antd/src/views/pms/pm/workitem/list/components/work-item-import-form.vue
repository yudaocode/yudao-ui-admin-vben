<script lang="ts" setup>
import type { FileType } from 'ant-design-vue/es/upload/interface';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { downloadFileFromBlobPart } from '@vben/utils';

import { Button, Modal, Upload } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import {
  getWorkItemImportTemplate,
  importWorkItem,
} from '#/api/pms/pm/workitem';
import { PmsWorkItemType } from '#/views/pms/pm/utils/constants';

import { useWorkItemImportFormSchema } from '../data';

defineOptions({ name: 'PmsWorkItemImportForm' });

const emit = defineEmits<{ success: [] }>();

const projectId = ref(0);
const workItemType = ref<number>(PmsWorkItemType.TASK);
const workItemTypeName = computed(
  () => getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, workItemType.value) || '-',
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    formItemClass: 'col-span-2',
    labelWidth: 150,
  },
  layout: 'horizontal',
  schema: useWorkItemImportFormSchema(),
  showDefaultActions: false,
});

/** 移除已选文件 */
function handleRemove() {
  formApi.setFieldValue('file', undefined);
}

/** 上传前：拦截文件，等待手动提交导入 */
function beforeUpload(uploadFile: FileType) {
  formApi.setFieldValue('file', uploadFile);
  return false;
}

/** 下载导入模板 */
async function downloadTemplate() {
  const data = await getWorkItemImportTemplate();
  downloadFileFromBlobPart({
    fileName: '工作项导入模板.xlsx',
    source: data,
  });
}

const [ModalComponent, modalApi] = useVbenModal({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      // 提交请求
      const { file } = await formApi.getValues();
      const result = await importWorkItem(
        projectId.value,
        workItemType.value,
        file,
      );
      const failureEntries = Object.entries(result.failureReasons);
      const failureText = failureEntries
        .map(([row, reason]) => `第 ${row} 行：${reason}`)
        .join('；');
      Modal.info({
        title: '导入结果',
        content: `导入成功 ${result.successCount} 条，失败 ${failureEntries.length} 条${
          failureText ? `；${failureText}` : ''
        }`,
      });
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      return;
    }
    const data = modalApi.getData() as { projectId: number; type: number };
    projectId.value = data.projectId;
    workItemType.value = data.type;
    await formApi.resetForm();
  },
});
</script>

<template>
  <ModalComponent :title="`${workItemTypeName}导入`" class="w-[560px]">
    <Form class="mx-4">
      <template #file>
        <div class="w-full">
          <Upload
            :on-remove="handleRemove"
            :before-upload="beforeUpload"
            :max-count="1"
            accept=".xls,.xlsx"
          >
            <Button type="primary">
              <IconifyIcon class="mr-1" icon="lucide:upload" />
              选择 Excel 文件
            </Button>
          </Upload>
          <div class="mt-2 text-xs text-muted-foreground">
            处理人填写用户编号，状态填写当前项目的状态名称；标签用逗号分隔。
          </div>
        </div>
      </template>
    </Form>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <Button @click="downloadTemplate">下载导入模板</Button>
      </div>
    </template>
  </ModalComponent>
</template>
