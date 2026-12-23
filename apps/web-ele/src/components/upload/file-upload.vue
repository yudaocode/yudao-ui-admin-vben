<script lang="ts" setup>
// oxlint-disable unicorn/no-nested-ternary
import type {
  UploadFile,
  UploadProgressEvent,
  UploadRawFile,
  UploadRequestOptions,
} from 'element-plus';

import type { FileUploadProps } from './types';

import type { AxiosProgressEvent } from '#/api/infra/file';

import { computed, getCurrentInstance, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';
import {
  checkFileSize,
  checkFileType,
  getAcceptString,
  getFileNameFromUrl,
  getUploadLimit,
  isObject,
  isString,
} from '@vben/utils';

import { ElButton, ElMessage, ElUpload } from 'element-plus';

import { FilePreviewModal } from '#/components/file-preview';

import { UploadResultStatus } from './types';
import { useUpload } from './use-upload';

defineOptions({ name: 'FileUpload', inheritAttrs: false });

const props = withDefaults(defineProps<FileUploadProps>(), {
  value: () => [],
  modelValue: undefined,
  directory: undefined,
  disabled: false,
  drag: false,
  maxSize: 5,
  maxNumber: 1,
  accept: () => ['doc', 'xls', 'ppt', 'txt', 'pdf'],
  returnText: false,
  returnTextType: 'text',
  showDescription: false,
});
const emit = defineEmits<{
  change: [value: string | string[]];
  delete: [file: UploadFile];
  preview: [file: UploadFile];
  returnText: [content: string];
  'update:fileSize': [size: number];
  'update:modelValue': [value: string | string[]];
  'update:value': [value: string | string[]];
}>();

const [PreviewModal, previewModalApi] = useVbenModal({
  connectedComponent: FilePreviewModal,
  destroyOnClose: true,
});

const instance = getCurrentInstance();
const isInnerOperate = ref<boolean>(false);
const acceptString = computed(() => getAcceptString(props.accept));
const limit = computed(() => getUploadLimit(props.maxNumber)); // undefined 表示不限数量
const dragHint = computed(() => {
  const hints: string[] = [];
  if (props.accept.length > 0) {
    hints.push(`支持${props.accept.join('/')}格式文件`);
  }
  if (props.maxSize > 0) {
    hints.push(`不超过${props.maxSize}MB`);
  }
  return hints.join('，');
});

const currentValue = computed(() =>
  props.modelValue === undefined ? props.value : props.modelValue,
); // 计算当前绑定的值，优先使用 modelValue

const isUsingModelValue = computed(() => props.modelValue !== undefined); // 判断是否使用 modelValue

const fileList = ref<UploadFile[]>([]);
const isLtMsg = ref<boolean>(true); // 文件大小错误提示
const isActMsg = ref<boolean>(true); // 文件类型错误提示
const isFirstRender = ref<boolean>(true); // 是否第一次渲染
const uploadNumber = ref<number>(0); // 上传文件计数器
const uploadList = ref<any[]>([]); // 临时上传列表
const uploading = computed(() =>
  fileList.value.some(
    (item) =>
      item.status === 'ready' || item.status === UploadResultStatus.UPLOADING,
  ),
); // 是否有文件尚未上传完成，含已选择待发送的文件

watch(
  currentValue,
  (v) => {
    if (isInnerOperate.value) {
      isInnerOperate.value = false;
      return;
    }
    // 外部重置绑定值时丢弃未完成的批次，迟到的上传结果不再写回
    uploadList.value = [];
    uploadNumber.value = 0;
    let value: string[] = [];
    if (v) {
      if (Array.isArray(v)) {
        value = v;
      } else {
        value.push(v);
      }
      fileList.value = value
        .map((item, i) => {
          if (item && isString(item)) {
            return {
              uid: -i,
              name: getFileNameFromUrl(item),
              status: UploadResultStatus.SUCCESS,
              url: item,
            } as UploadFile;
          } else if (item && isObject(item)) {
            const file = item as unknown as Record<string, any>;
            return {
              uid: file.uid ?? -i,
              name: file.name ?? '',
              status: file.status ?? UploadResultStatus.SUCCESS,
              url: file.url,
            } as UploadFile;
          }
          return null;
        })
        .filter(Boolean) as UploadFile[];
    } else {
      // 值为空时清空文件列表
      fileList.value = [];
    }
    if (!isFirstRender.value) {
      emit('change', value);
      isFirstRender.value = false;
    }
  },
  {
    immediate: true,
    deep: true,
  },
);

/** 处理文件删除 */
function handleRemove(file: UploadFile) {
  if (fileList.value) {
    const index = fileList.value.findIndex((item) => item.uid === file.uid);
    index !== -1 && fileList.value.splice(index, 1);
    const value = getValue();
    isInnerOperate.value = true;
    emit('update:value', value);
    emit('update:modelValue', value);
    emit('change', value);
    emit('delete', file);
  }
}

/** 处理文件预览：父组件监听 preview 时由其处理，否则打开预览弹窗 */
function handlePreview(file: UploadFile) {
  emit('preview', file);
  const url = file.url || file.response;
  if (instance?.vnode.props?.onPreview || !url) {
    return;
  }
  previewModalApi
    .setData({ downloadable: true, fileName: file.name, url })
    .open();
}

/** 处理文件数量超限 */
function handleExceed() {
  ElMessage.error($t('ui.upload.maxNumber', [limit.value]));
}

/** 处理上传错误 */
function handleUploadError(error: any) {
  console.error('上传错误:', error);
  // 上传失败时减少计数器
  uploadNumber.value = Math.max(0, uploadNumber.value - 1);
  // 同批其它文件已上传成功时照常写回
  completeUploadBatch();
}

/**
 * 上传前校验
 * @param file 待上传的文件
 * @returns 是否允许上传
 */
async function beforeUpload(file: File) {
  // 检查文件数量限制（使用 getValue 获取实际已上传的文件数量；只读取文件内容时不计数）
  if (!props.returnText && limit.value !== undefined) {
    const currentFiles = getValue();
    const currentCount = Array.isArray(currentFiles)
      ? currentFiles.length
      : currentFiles
        ? currentFiles.split(',').length
        : 0;
    if (currentCount >= limit.value) {
      ElMessage.error($t('ui.upload.maxNumber', [limit.value]));
      return false;
    }
  }

  const { maxSize, accept } = props;
  if (!checkFileType(file, accept)) {
    ElMessage.error($t('ui.upload.acceptUpload', [accept.join('/')]));
    isActMsg.value = false;
    // 防止弹出多个错误提示
    setTimeout(() => (isActMsg.value = true), 1000);
    return false;
  }
  if (!checkFileSize(file, maxSize)) {
    ElMessage.error($t('ui.upload.maxSizeMultiple', [maxSize]));
    isLtMsg.value = false;
    // 防止弹出多个错误提示
    setTimeout(() => (isLtMsg.value = true), 1000);
    return false;
  }

  // 读取文件内容时不上传文件
  if (props.returnText) {
    const fileContent =
      props.returnTextType === 'base64'
        ? await readFileAsBase64(file)
        : await file.text();
    emit('returnText', fileContent);
    return false;
  }
  // 只有在验证通过后才增加计数器
  uploadNumber.value++;
  return true;
}

/** 读取文件为 base64 */
function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const result = String(reader.result ?? '');
      resolve(result.slice(result.indexOf(',') + 1));
    });
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

/** 自定义上传请求 */
async function customRequest(options: UploadRequestOptions) {
  const { httpRequest } = useUpload(props.directory);
  try {
    // 上传文件
    const progressEvent: AxiosProgressEvent = (e) => {
      const percent = e.total ? Math.trunc((e.loaded / e.total) * 100) : 0;
      options.onProgress!({
        percent,
        total: e.total || 0,
        loaded: e.loaded || 0,
        lengthComputable: true,
      } as unknown as UploadProgressEvent);
    };
    const res = await httpRequest(options.file, progressEvent);

    // 处理上传成功后的逻辑
    handleUploadSuccess(res, options.file);

    options.onSuccess!(res);
    ElMessage.success($t('ui.upload.uploadSuccess'));
  } catch (error: any) {
    console.error(error);
    options.onError!(error);
    handleUploadError(error);
  }
}

/**
 * 处理上传成功
 * @param url 文件访问地址
 * @param file 上传的文件
 */
function handleUploadSuccess(url: string, file: UploadRawFile) {
  const index = fileList.value.findIndex((item) => item.uid === file.uid);
  if (index === -1) {
    // 文件已删除或绑定值已重置，迟到的结果不再写回
    uploadNumber.value = Math.max(0, uploadNumber.value - 1);
    completeUploadBatch();
    return;
  }
  // 删除临时文件
  fileList.value.splice(index, 1);

  // 添加到临时上传列表
  uploadList.value.push({
    name: file.name,
    url,
    status: UploadResultStatus.SUCCESS,
    uid: file.uid,
  });

  // 检查是否所有文件都上传完成
  if (completeUploadBatch()) {
    // 通知调用方最新上传文件的大小（用于保存文件元数据）
    emit('update:fileSize', file.size);
  }
}

/**
 * 本批文件都结束后，把上传成功的文件写回列表并更新绑定值
 * @returns 是否写回了文件
 */
function completeUploadBatch() {
  if (uploadList.value.length < uploadNumber.value) {
    return false;
  }
  const uploadedList = uploadList.value;
  uploadList.value = [];
  uploadNumber.value = 0;
  if (uploadedList.length === 0) {
    return false;
  }
  fileList.value.push(...uploadedList);

  // 更新值
  const value = getValue();
  isInnerOperate.value = true;
  emit('update:value', value);
  emit('update:modelValue', value);
  emit('change', value);
  return true;
}

/**
 * 获取当前文件列表的值
 * @returns 数量上限为 1 时返回单个地址；否则按绑定值的形态返回地址数组或逗号分隔的字符串
 */
function getValue() {
  const list = (fileList.value || [])
    .filter((item) => item?.status === UploadResultStatus.SUCCESS)
    .map((item: any) => item?.url || item?.response);
  if (props.maxNumber === 1) {
    return list[0] || '';
  }
  if (isUsingModelValue.value) {
    return Array.isArray(props.modelValue) ? list : list.join(',');
  }
  return Array.isArray(props.value) ? list : list.join(',');
}

/** 供父组件提交前判断是否仍有文件在上传 */
defineExpose({ uploading });
</script>

<template>
  <div class="w-full">
    <ElUpload
      v-bind="$attrs"
      v-model:file-list="fileList"
      :accept="acceptString"
      :before-upload="beforeUpload"
      :http-request="customRequest"
      :disabled="disabled"
      :limit="limit"
      :multiple="!returnText && maxNumber !== 1"
      :drag="drag"
      list-type="text"
      :on-remove="handleRemove"
      :on-preview="handlePreview"
      :on-exceed="handleExceed"
    >
      <template v-if="drag">
        <div class="upload-drag-area">
          <p class="upload-drag-icon">
            <IconifyIcon icon="lucide:cloud-upload" :size="48" />
          </p>
          <p class="upload-drag-text">点击或拖拽文件到此区域上传</p>
          <p v-if="dragHint" class="upload-drag-hint">{{ dragHint }}</p>
        </div>
      </template>
      <template v-else>
        <ElButton
          v-if="fileList && (limit === undefined || fileList.length < limit)"
          type="primary"
        >
          <IconifyIcon icon="lucide:cloud-upload" class="mr-1" />
          {{ $t('ui.upload.upload') }}
        </ElButton>
      </template>
    </ElUpload>
    <div
      v-if="showDescription && !drag && (maxSize > 0 || accept.length > 0)"
      class="mt-2 flex flex-wrap items-center text-sm"
    >
      请上传
      <template v-if="maxSize > 0">
        不超过
        <span class="mx-1 font-bold text-primary">{{ maxSize }}MB</span>
        的
      </template>
      <template v-if="accept.length > 0">
        <span class="mx-1 font-bold text-primary">{{ accept.join('/') }}</span>
        格式
      </template>
      文件
    </div>
    <!-- 预览弹窗 -->
    <PreviewModal />
  </div>
</template>

<style scoped>
.upload-drag-area {
  padding: 20px;
  text-align: center;
  background-color: #fafafa;
  border-radius: 8px;
  transition: border-color 0.3s;
}

.upload-drag-area:hover {
  border-color: var(--el-color-primary);
}

.upload-drag-icon {
  margin-bottom: 16px;
  color: #d9d9d9;
}

.upload-drag-text {
  margin-bottom: 8px;
  font-size: 16px;
  color: #666;
}

.upload-drag-hint {
  font-size: 14px;
  color: #999;
}
</style>
