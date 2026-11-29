<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';
import type { UploadRequestOption } from 'ant-design-vue/lib/vc-upload/interface';

import type { PropType } from 'vue';

import type { AxiosProgressEvent } from '#/api/infra/file';

import { computed, getCurrentInstance, inject, reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { generateAcceptedFileTypes, isHttpUrl } from '@vben/utils';

import {
  Button,
  Form,
  Input,
  message,
  RadioButton,
  RadioGroup,
  Tag,
  Tooltip,
  UploadDragger,
} from 'ant-design-vue';

import { useUpload } from '#/components/upload/use-upload';

import { KnowledgeDocumentSourceEnum } from '../../../../constants';

const props = defineProps({
  modelValue: {
    type: Object as PropType<any>,
    required: true,
  },
});

const emit = defineEmits(['update:modelValue']);

const parent = inject('parent', null) as any; // 获取父组件实例
const { uploadUrl, httpRequest } = useUpload(); // 使用上传组件的钩子
const sourceType = ref(KnowledgeDocumentSourceEnum.UPLOAD); // 来源
const uploadingCount = ref(0); // 上传中的文件数量
const urlFormRef = ref<FormInstance>();
const urlForm = reactive({ url: '', name: '' });
const urlRules: Record<string, Rule[]> = {
  url: [
    { required: true, message: '请输入文档链接', trigger: 'blur' },
    {
      validator: async (_rule: Rule, value: string) => {
        if (value && !isHttpUrl(value)) {
          throw new Error('链接需以 http:// 或 https:// 开头');
        }
      },
      trigger: 'blur',
    },
  ],
  name: [{ required: true, message: '请输入文档名称', trigger: 'blur' }],
};

// 支持的文件类型和大小限制
const supportedFileTypes = [
  'TXT',
  'MARKDOWN',
  'MDX',
  'PDF',
  'HTML',
  'XLSX',
  'XLS',
  'DOC',
  'DOCX',
  'CSV',
  'EML',
  'MSG',
  'PPTX',
  'XML',
  'EPUB',
  'PPT',
  'MD',
  'HTM',
];
const allowedExtensions = new Set(
  supportedFileTypes.map((ext) => ext.toLowerCase()),
); // 小写的扩展名列表
const maxFileSize = 15; // 最大文件大小(MB)

// 构建 accept 属性值，用于限制文件选择对话框中可见的文件类型
const acceptedFileTypes = computed(() =>
  generateAcceptedFileTypes(supportedFileTypes),
);

/** 表单数据 */
const modelData = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
});

/** 是否可以进入下一步：至少一个文件且没有上传中的文件 */
const isAllUploaded = computed(() => {
  return (
    modelData.value.list &&
    modelData.value.list.length > 0 &&
    uploadingCount.value === 0
  );
});

/** 上传前检查文件类型和大小 */
function beforeUpload(file: File) {
  // 1.1 检查文件扩展名
  const fileName = file.name.toLowerCase();
  const fileExtension = fileName.slice(fileName.lastIndexOf('.') + 1);
  if (!allowedExtensions.has(fileExtension)) {
    message.error('不支持的文件类型！');
    return false;
  }
  // 1.2 检查文件大小
  if (!(file.size / 1024 / 1024 < maxFileSize)) {
    message.error(`文件大小不能超过 ${maxFileSize} MB！`);
    return false;
  }
  // 2. 增加上传中的文件计数
  uploadingCount.value++;
  return true;
}

/** 上传文件 */
async function customRequest(info: UploadRequestOption) {
  const file = info.file as File;
  try {
    const progressEvent: AxiosProgressEvent = (e) => {
      const percent = Math.trunc((e.loaded / e.total!) * 100);
      info.onProgress!({ percent });
    };
    const res: any = await httpRequest(file, progressEvent);
    info.onSuccess!(res);
    const url = typeof res === 'string' ? res : res?.url;
    if (url) {
      emit('update:modelValue', {
        ...props.modelValue,
        list: [
          ...(props.modelValue.list || []),
          {
            name: file.name,
            url,
            source: KnowledgeDocumentSourceEnum.UPLOAD,
            fileSize: file.size, // 原文件字节数随文档保存
          },
        ],
      });
    } else {
      message.error(`文件 ${file.name} 上传失败`);
    }
  } catch (error: any) {
    message.error(`文件 ${file.name} 上传失败: ${error?.message || error}`);
    info.onError!(error);
  } finally {
    uploadingCount.value = Math.max(0, uploadingCount.value - 1);
  }
}

/** 添加远程链接 */
async function addUrl() {
  try {
    await urlFormRef.value?.validate();
  } catch {
    return;
  }
  emit('update:modelValue', {
    ...props.modelValue,
    list: [
      ...(props.modelValue.list || []),
      {
        name: urlForm.name,
        url: urlForm.url,
        source: KnowledgeDocumentSourceEnum.URL,
      },
    ],
  });
  urlForm.url = '';
  urlForm.name = '';
  urlFormRef.value?.clearValidate();
}

/** 从列表中移除文件 */
function removeFile(index: number) {
  const newList = [...props.modelValue.list];
  newList.splice(index, 1);
  emit('update:modelValue', {
    ...props.modelValue,
    list: newList,
  });
}

/** 下一步按钮处理 */
function handleNextStep() {
  if (!modelData.value.list || modelData.value.list.length === 0) {
    message.warning('请添加至少一个文件');
    return;
  }
  if (uploadingCount.value > 0) {
    message.warning('请等待所有文件上传完成');
    return;
  }
  const parentEl = parent || getCurrentInstance()?.parent;
  if (parentEl && typeof parentEl.exposed?.goToNextStep === 'function') {
    parentEl.exposed.goToNextStep();
  }
}
</script>

<template>
  <div class="mt-5">
    <RadioGroup v-model:value="sourceType" button-style="solid" class="mb-4">
      <RadioButton :value="KnowledgeDocumentSourceEnum.UPLOAD">
        本地文件
      </RadioButton>
      <RadioButton :value="KnowledgeDocumentSourceEnum.URL">
        远程链接
      </RadioButton>
    </RadioGroup>

    <!-- 本地文件 -->
    <div v-show="sourceType === KnowledgeDocumentSourceEnum.UPLOAD">
      <UploadDragger
        :action="uploadUrl"
        :accept="acceptedFileTypes"
        :show-upload-list="false"
        :before-upload="beforeUpload"
        :custom-request="customRequest"
        :multiple="true"
      >
        <div class="flex flex-col items-center justify-center py-5">
          <IconifyIcon
            icon="lucide:cloud-upload"
            class="mb-2.5 size-12 text-gray-400"
          />
          <div class="text-base text-gray-600">
            拖拽文件至此，或者
            <em class="cursor-pointer not-italic text-primary">选择文件</em>
          </div>
          <div class="mt-2.5 text-xs text-gray-400">
            已支持 {{ supportedFileTypes.join('、') }}，每个文件不超过
            {{ maxFileSize }} MB。
          </div>
        </div>
      </UploadDragger>
    </div>

    <!-- 远程链接 -->
    <Form
      v-show="sourceType === KnowledgeDocumentSourceEnum.URL"
      ref="urlFormRef"
      :model="urlForm"
      :rules="urlRules"
      :label-col="{ style: { width: '90px' } }"
    >
      <Form.Item name="url">
        <template #label>
          <span class="inline-flex items-center">
            文档链接
            <Tooltip title="http(s) 文档链接，后端下载后解析">
              <IconifyIcon icon="lucide:circle-help" class="ml-1" />
            </Tooltip>
          </span>
        </template>
        <Input
          v-model:value="urlForm.url"
          :maxlength="1024"
          placeholder="请输入文档链接"
        />
      </Form.Item>
      <Form.Item label="显示名称" name="name">
        <Input
          v-model:value="urlForm.name"
          :maxlength="255"
          placeholder="请输入文档名称（含扩展名）"
        />
      </Form.Item>
      <Form.Item :wrapper-col="{ style: { marginLeft: '90px' } }">
        <Button @click="addUrl">添加到导入列表</Button>
      </Form.Item>
    </Form>

    <div
      v-if="modelData.list && modelData.list.length > 0"
      class="mt-4 grid grid-cols-1 gap-2"
    >
      <div
        v-for="(file, index) in modelData.list"
        :key="index"
        class="flex items-center justify-between rounded-sm border-l-4 border-l-blue-500 px-3 py-1 shadow-sm transition-all duration-300 hover:bg-blue-50 dark:hover:bg-blue-950"
      >
        <div class="flex items-center">
          <IconifyIcon icon="lucide:file-text" class="mr-2 text-blue-500" />
          <span class="break-all text-[13px]">{{ file.name }}</span>
          <Tag class="ml-2">
            {{
              file.source === KnowledgeDocumentSourceEnum.URL
                ? '远程链接'
                : '本地文件'
            }}
          </Tag>
        </div>
        <Button
          danger
          type="link"
          class="ml-2"
          @click="removeFile(Number(index))"
        >
          <IconifyIcon icon="lucide:trash-2" />
        </Button>
      </div>
    </div>

    <div class="mt-5 flex justify-end">
      <Button type="primary" :disabled="!isAllUploaded" @click="handleNextStep">
        下一步
      </Button>
    </div>
  </div>
</template>
