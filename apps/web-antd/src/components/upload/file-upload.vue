<script lang="ts" setup>
import type { UploadFile, UploadProps } from 'ant-design-vue';
import type { FileType } from 'ant-design-vue/es/upload/interface';
import type { UploadRequestOption } from 'ant-design-vue/lib/vc-upload/interface';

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

import { Button, message, Upload } from 'ant-design-vue';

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
  showDownloadIcon: true,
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

const fileList = ref<UploadProps['fileList']>([]);
const isLtMsg = ref<boolean>(true); // 文件大小错误提示
const isActMsg = ref<boolean>(true); // 文件类型错误提示
const isFirstRender = ref<boolean>(true); // 是否第一次渲染
const uploadNumber = ref<number>(0); // 上传文件计数器
const uploadList = ref<any[]>([]); // 临时上传列表
const uploading = computed(
  () =>
    fileList.value?.some(
      (item) => item.status === UploadResultStatus.UPLOADING,
    ) ?? false,
); // 是否有文件尚未上传完成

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
              uid: `${-i}`,
              name: getFileNameFromUrl(item),
              status: UploadResultStatus.DONE,
              url: item,
            };
          } else if (item && isObject(item)) {
            return item;
          }
          return null;
        })
        .filter(Boolean) as UploadProps['fileList'];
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
async function handleRemove(file: UploadFile) {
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
    .setData({
      downloadable: props.showDownloadIcon,
      fileName: file.name,
      url,
    })
    .open();
}

/** 处理拖入的文件格式不符 */
function handleReject() {
  message.error($t('ui.upload.acceptUpload', [props.accept.join('/')]));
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
 * @param files 本次选择的全部文件
 * @returns 是否允许上传
 */
async function beforeUpload(file: FileType, files: FileType[] = [file]) {
  // 已有文件加本批文件超过数量限制时整批拒绝（只读取文件内容时不计数）
  if (
    !props.returnText &&
    limit.value !== undefined &&
    fileList.value!.length + files.length > limit.value
  ) {
    // 同批只提示一次
    if (files[0] === file) {
      message.error($t('ui.upload.maxNumber', [limit.value]));
    }
    return Upload.LIST_IGNORE;
  }

  const { maxSize, accept } = props;
  if (!checkFileType(file, accept)) {
    message.error($t('ui.upload.acceptUpload', [accept.join('/')]));
    isActMsg.value = false;
    // 防止弹出多个错误提示
    setTimeout(() => (isActMsg.value = true), 1000);
    return Upload.LIST_IGNORE;
  }
  if (!checkFileSize(file, maxSize)) {
    message.error($t('ui.upload.maxSizeMultiple', [maxSize]));
    isLtMsg.value = false;
    // 防止弹出多个错误提示
    setTimeout(() => (isLtMsg.value = true), 1000);
    return Upload.LIST_IGNORE;
  }

  // 读取文件内容时不上传文件
  if (props.returnText) {
    const fileContent =
      props.returnTextType === 'base64'
        ? await readFileAsBase64(file)
        : await file.text();
    emit('returnText', fileContent);
    return Upload.LIST_IGNORE;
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
async function customRequest(info: UploadRequestOption) {
  const { httpRequest } = useUpload(props.directory);
  try {
    // 上传文件
    const progressEvent: AxiosProgressEvent = (e) => {
      const percent = e.total ? Math.trunc((e.loaded / e.total) * 100) : 0;
      info.onProgress!({ percent });
    };
    const res = await httpRequest(info.file as File, progressEvent);

    // 处理上传成功后的逻辑
    handleUploadSuccess(res, info.file as File & { uid: string });

    info.onSuccess!(res);
    message.success($t('ui.upload.uploadSuccess'));
  } catch (error: any) {
    console.error(error);
    info.onError!(error);
    handleUploadError(error);
  }
}

/**
 * 处理上传成功
 * @param url 文件访问地址
 * @param file 上传的文件
 */
function handleUploadSuccess(url: string, file: File & { uid: string }) {
  const index = fileList.value?.findIndex((item) => item.uid === file.uid);
  if (index === undefined || index === -1) {
    // 文件已删除或绑定值已重置，迟到的结果不再写回
    uploadNumber.value = Math.max(0, uploadNumber.value - 1);
    completeUploadBatch();
    return;
  }
  // 删除临时文件
  fileList.value?.splice(index, 1);

  // 添加到临时上传列表
  uploadList.value.push({
    name: file.name,
    url,
    status: UploadResultStatus.DONE,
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
  fileList.value = fileList.value?.filter(
    (item) => !uploadedList.some((uploaded) => uploaded.uid === item.uid),
  );
  fileList.value?.push(...uploadedList);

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
    .filter((item) => item?.status === UploadResultStatus.DONE)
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
  <div>
    <Upload
      v-bind="$attrs"
      v-model:file-list="fileList"
      :accept="acceptString"
      :before-upload="beforeUpload"
      :custom-request="customRequest"
      :disabled="disabled"
      :max-count="limit"
      :multiple="!returnText && maxNumber !== 1"
      list-type="text"
      :progress="{ showInfo: true }"
      :show-upload-list="{
        showPreviewIcon: true,
        showRemoveIcon: true,
        showDownloadIcon,
      }"
      @remove="handleRemove"
      @preview="handlePreview"
      @reject="handleReject"
    >
      <div v-if="drag" class="upload-drag-area">
        <p class="ant-upload-drag-icon">
          <IconifyIcon icon="lucide:cloud-upload" />
        </p>
        <p class="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p v-if="dragHint" class="ant-upload-hint">{{ dragHint }}</p>
      </div>
      <div
        v-else-if="fileList && (limit === undefined || fileList.length < limit)"
      >
        <Button>
          <IconifyIcon icon="lucide:cloud-upload" />
          {{ $t('ui.upload.upload') }}
        </Button>
      </div>
      <div
        v-if="showDescription && !drag && (maxSize > 0 || accept.length)"
        class="mt-2 flex flex-wrap items-center"
      >
        请上传
        <template v-if="maxSize > 0">
          不超过
          <div class="mx-1 font-bold text-primary">{{ maxSize }}MB</div>
          的
        </template>
        <template v-if="accept.length">
          <div class="mx-1 font-bold text-primary">{{ accept.join('/') }}</div>
          格式
        </template>
        文件
      </div>
    </Upload>
    <!-- 预览弹窗 -->
    <PreviewModal />
  </div>
</template>

<style scoped>
.upload-drag-area {
  padding: 20px;
  text-align: center;
  background-color: #fafafa;
  border: 2px dashed #d9d9d9;
  border-radius: 8px;
  transition: border-color 0.3s;
}

.upload-drag-area:hover {
  border-color: #1890ff;
}

.ant-upload-drag-icon {
  margin-bottom: 16px;
  font-size: 48px;
  color: #d9d9d9;
}

.ant-upload-text {
  margin-bottom: 8px;
  font-size: 16px;
  color: #666;
}

.ant-upload-hint {
  font-size: 14px;
  color: #999;
}
</style>

<style>
/* 文件上传列表显示手型光标样式失效。不知道为啥. 先这里加上 */
.ant-upload-list-text .ant-upload-list-item {
  cursor: pointer;
}
</style>
