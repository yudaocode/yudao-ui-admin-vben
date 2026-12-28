<!-- 通用 Excel 导入弹窗：业务传入导入、模板下载函数和结果文案，组件负责选择文件、提交与结果提示 -->
<script lang="ts" setup>
import type { FileType } from 'ant-design-vue/es/upload/interface';

import type { ExcelImportApi, ExcelImportTemplateApi } from './types';

import type { VbenFormSchema } from '#/adapter/form';

import { alert, useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { checkFileType, download } from '@vben/utils';

import { Button, message, Upload } from 'ant-design-vue';

import { useVbenForm, z } from '#/adapter/form';
import { $t } from '#/locales';

defineOptions({ name: 'ExcelImportForm' });

const props = withDefaults(
  defineProps<{
    drag?: boolean; // 是否使用拖拽上传区，默认只显示「选择 Excel 文件」按钮
    fileLabel?: string; // 文件字段的标签
    fileTip?: string; // 文件选择框下方的填写说明，不传时不显示
    formatResult?: (result: any) => string; // 导入结果的提示文案，不传或返回空串时只提示操作成功
    importApi: ExcelImportApi; // 导入请求，业务传入已有的 API 方法
    maxSize?: number; // 文件大小上限，单位 MB，不传时不限制
    schema?: VbenFormSchema[]; // 排在文件字段之前的业务字段，如负责人
    templateApi?: ExcelImportTemplateApi; // 模板下载请求，不传时不显示「下载导入模板」
    templateFileName?: string; // 模板下载的文件名
    title?: string; // 弹窗标题
    updateSupportText?: string; // 「是否覆盖」开关的说明，不传时不显示开关
  }>(),
  {
    drag: false,
    fileLabel: 'Excel 文件',
    fileTip: '',
    formatResult: undefined,
    maxSize: undefined,
    schema: () => [],
    templateApi: undefined,
    templateFileName: '导入模板.xls',
    title: '导入',
    updateSupportText: '',
  },
);
const emit = defineEmits<{ success: [result: any] }>();
const fileHint = `仅允许导入 xls、xlsx 格式文件${props.maxSize ? `，不超过 ${props.maxSize}MB` : ''}`; // 拖拽上传区的格式与大小提示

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
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const { file, updateSupport, ...values } = await formApi.getValues();
      const result = await props.importApi(file, !!updateSupport, values);
      await modalApi.close();
      // 发送操作成功的事件
      emit('success', result);
      const text = props.formatResult?.(result);
      if (text) {
        await alert(text, '导入结果', { contentClass: 'break-words' });
      } else {
        message.success($t('ui.actionMessage.operationSuccess'));
      }
    } finally {
      modalApi.unlock();
    }
  },
});

/** 导入表单：业务字段、文件和可选的「是否覆盖」开关 */
function useImportFormSchema(): VbenFormSchema[] {
  const sizeText = props.maxSize ? `，不超过 ${props.maxSize}MB` : '';
  const schema: VbenFormSchema[] = [
    ...props.schema,
    {
      fieldName: 'file',
      label: props.fileLabel,
      component: 'Upload',
      rules: 'required',
      help: `仅允许导入 xls、xlsx 格式文件${sizeText}`,
    },
  ];
  if (props.updateSupportText) {
    schema.push({
      fieldName: 'updateSupport',
      label: '是否覆盖',
      component: 'Switch',
      componentProps: {
        checkedChildren: '是',
        unCheckedChildren: '否',
      },
      rules: z.boolean().default(false),
      help: props.updateSupportText,
    });
  }
  return schema;
}

/** 选择文件：只接受 xls、xlsx，超出大小上限的文件不加入列表 */
function beforeUpload(file: FileType) {
  if (!checkFileType(file, ['xls', 'xlsx'])) {
    message.error('仅允许导入 xls、xlsx 格式文件');
    return Upload.LIST_IGNORE;
  }
  if (props.maxSize && file.size / 1024 / 1024 > props.maxSize) {
    message.error(`文件大小不能超过 ${props.maxSize}MB`);
    return Upload.LIST_IGNORE;
  }
  formApi.setFieldValue('file', file);
  return false;
}

/** 移除文件 */
function handleRemove() {
  formApi.setFieldValue('file', undefined);
}

/** 下载导入模板 */
async function handleDownload() {
  if (!props.templateApi) {
    return;
  }
  const data = await props.templateApi();
  download.excel(data, props.templateFileName);
}
</script>

<template>
  <Modal :title="title" class="w-1/3">
    <Form class="mx-4">
      <template #file>
        <div class="w-full">
          <Upload.Dragger
            v-if="drag"
            :max-count="1"
            accept=".xls,.xlsx"
            :before-upload="beforeUpload"
            @remove="handleRemove"
          >
            <p class="ant-upload-drag-icon flex justify-center">
              <IconifyIcon class="text-3xl" icon="lucide:cloud-upload" />
            </p>
            <p class="ant-upload-text">将文件拖到此处，或点击上传</p>
            <p class="ant-upload-hint">{{ fileHint }}</p>
          </Upload.Dragger>
          <Upload
            v-else
            :max-count="1"
            accept=".xls,.xlsx"
            :before-upload="beforeUpload"
            @remove="handleRemove"
          >
            <Button type="primary"> 选择 Excel 文件 </Button>
          </Upload>
          <div v-if="fileTip" class="mt-2 text-xs text-muted-foreground">
            {{ fileTip }}
          </div>
        </div>
      </template>
    </Form>
    <template v-if="templateApi" #prepend-footer>
      <div class="flex flex-auto items-center">
        <Button @click="handleDownload"> 下载导入模板 </Button>
      </div>
    </template>
  </Modal>
</template>
