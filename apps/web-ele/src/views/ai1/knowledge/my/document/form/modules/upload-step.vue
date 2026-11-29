<script lang="ts" setup>
import type {
  FormInstance,
  FormRules,
  UploadRawFile,
  UploadRequestOptions,
} from 'element-plus';

import type { PropType } from 'vue';

import type { AxiosProgressEvent } from '#/api/infra/file';

import { computed, getCurrentInstance, inject, reactive, ref } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { generateAcceptedFileTypes, isHttpUrl } from '@vben/utils';

import {
  ElButton,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElRadioButton,
  ElRadioGroup,
  ElTag,
  ElTooltip,
  ElUpload,
} from 'element-plus';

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
const urlRules: FormRules = {
  url: [
    { required: true, message: '请输入文档链接', trigger: 'blur' },
    {
      validator: (_rule: any, value: string, callback: any) =>
        !value || isHttpUrl(value)
          ? callback()
          : callback(new Error('链接需以 http:// 或 https:// 开头')),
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
function beforeUpload(file: UploadRawFile) {
  // 1.1 检查文件扩展名
  const fileName = file.name.toLowerCase();
  const fileExtension = fileName.slice(fileName.lastIndexOf('.') + 1);
  if (!allowedExtensions.has(fileExtension)) {
    ElMessage.error('不支持的文件类型！');
    return false;
  }
  // 1.2 检查文件大小
  if (!(file.size / 1024 / 1024 < maxFileSize)) {
    ElMessage.error(`文件大小不能超过 ${maxFileSize} MB！`);
    return false;
  }
  // 2. 增加上传中的文件计数
  uploadingCount.value++;
  return true;
}

/** 上传文件 */
async function customRequest(options: UploadRequestOptions) {
  const file = options.file;
  try {
    const progressEvent: AxiosProgressEvent = (e) => {
      const percent = Math.trunc((e.loaded / e.total!) * 100);
      options.onProgress({ percent } as any);
    };
    const res: any = await httpRequest(file, progressEvent);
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
      ElMessage.error(`文件 ${file.name} 上传失败`);
    }
    return res;
  } catch (error: any) {
    ElMessage.error(`文件 ${file.name} 上传失败: ${error?.message || error}`);
    throw error;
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
    ElMessage.warning('请添加至少一个文件');
    return;
  }
  if (uploadingCount.value > 0) {
    ElMessage.warning('请等待所有文件上传完成');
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
    <ElRadioGroup v-model="sourceType" class="mb-4">
      <ElRadioButton :value="KnowledgeDocumentSourceEnum.UPLOAD">
        本地文件
      </ElRadioButton>
      <ElRadioButton :value="KnowledgeDocumentSourceEnum.URL">
        远程链接
      </ElRadioButton>
    </ElRadioGroup>

    <!-- 本地文件 -->
    <div v-show="sourceType === KnowledgeDocumentSourceEnum.UPLOAD">
      <ElUpload
        drag
        :action="uploadUrl"
        :auto-upload="true"
        :before-upload="beforeUpload"
        :http-request="customRequest"
        :multiple="true"
        :show-file-list="false"
        :accept="acceptedFileTypes"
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
      </ElUpload>
    </div>

    <!-- 远程链接 -->
    <ElForm
      v-show="sourceType === KnowledgeDocumentSourceEnum.URL"
      ref="urlFormRef"
      :model="urlForm"
      :rules="urlRules"
      label-width="90px"
    >
      <ElFormItem prop="url">
        <template #label>
          <span class="inline-flex items-center">
            文档链接
            <ElTooltip content="http(s) 文档链接，后端下载后解析">
              <IconifyIcon icon="lucide:circle-help" class="ml-1" />
            </ElTooltip>
          </span>
        </template>
        <ElInput
          v-model="urlForm.url"
          maxlength="1024"
          placeholder="请输入文档链接"
        />
      </ElFormItem>
      <ElFormItem label="显示名称" prop="name">
        <ElInput
          v-model="urlForm.name"
          maxlength="255"
          placeholder="请输入文档名称（含扩展名）"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="addUrl">添加到导入列表</ElButton>
      </ElFormItem>
    </ElForm>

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
          <ElTag size="small" type="info" class="ml-2">
            {{
              file.source === KnowledgeDocumentSourceEnum.URL
                ? '远程链接'
                : '本地文件'
            }}
          </ElTag>
        </div>
        <ElButton
          type="danger"
          link
          class="ml-2"
          @click="removeFile(Number(index))"
        >
          <IconifyIcon icon="lucide:trash-2" />
        </ElButton>
      </div>
    </div>

    <div class="mt-5 flex justify-end">
      <ElButton
        type="primary"
        :disabled="!isAllUploaded"
        @click="handleNextStep"
      >
        下一步
      </ElButton>
    </div>
  </div>
</template>
