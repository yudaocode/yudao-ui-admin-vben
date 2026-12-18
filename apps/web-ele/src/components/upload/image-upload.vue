<script lang="ts" setup>
import type {
  UploadFile,
  UploadProgressEvent,
  UploadRequestOptions,
} from 'element-plus';

import type { ImageUploadProps } from './types';

import type { AxiosProgressEvent } from '#/api/infra/file';

import { computed, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';
import {
  checkFileSize,
  checkFileType,
  defaultImageAccepts,
  getAcceptString,
  getUploadLimit,
  isObject,
  isString,
} from '@vben/utils';

import { ElDialog, ElMessage, ElUpload } from 'element-plus';

import { UploadResultStatus } from './types';
import { useUpload } from './use-upload';

defineOptions({ name: 'ImageUpload', inheritAttrs: false });

const props = withDefaults(defineProps<ImageUploadProps>(), {
  value: () => [],
  modelValue: undefined,
  directory: undefined,
  disabled: false,
  listType: 'picture-card',
  maxSize: 5,
  maxNumber: 5,
  accept: () => ['image/jpeg', 'image/png', 'image/gif'],
  multiple: false,
  showDescription: true,
});
const emit = defineEmits<{
  change: [value: string | string[]];
  delete: [file: UploadFile];
  'update:modelValue': [value: string | string[]];
  'update:value': [value: string | string[]];
}>();
const isInnerOperate = ref<boolean>(false);
const imageAccept = computed(() =>
  props.accept.length > 0 ? props.accept : defaultImageAccepts,
); // 空数组按默认图片扩展名
const acceptString = computed(() => getAcceptString(imageAccept.value));
const acceptLabel = computed(() =>
  imageAccept.value
    .map((item) => (item.includes('/') ? item.split('/')[1] : item))
    .join('/'),
); // 提示文案展示扩展名，MIME 取子类型
const limit = computed(() =>
  props.multiple ? getUploadLimit(props.maxNumber) : 1,
); // 单图固定 1 张；多图为 undefined 时不限数量

const currentValue = computed(() => {
  return props.modelValue === undefined ? props.value : props.modelValue;
}); // 计算当前绑定的值，优先使用 modelValue

const isUsingModelValue = computed(() => props.modelValue !== undefined); // 判断是否使用 modelValue
const previewOpen = ref<boolean>(false); // 是否展示预览
const previewImage = ref<string>(''); // 预览图片
const previewTitle = ref<string>(''); // 预览标题

const fileList = ref<UploadFile[]>([]);
const isLtMsg = ref<boolean>(true); // 文件大小错误提示
const isActMsg = ref<boolean>(true); // 文件类型错误提示
const isFirstRender = ref<boolean>(true); // 是否第一次渲染
const uploadNumber = ref<number>(0); // 上传文件计数器
const uploadList = ref<any[]>([]); // 临时上传列表

watch(
  currentValue,
  async (v) => {
    if (isInnerOperate.value) {
      isInnerOperate.value = false;
      return;
    }
    let value: string | string[] = [];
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
              name: item.slice(Math.max(0, item.lastIndexOf('/') + 1)),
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

/** 将文件转换为 Base64 格式 */
function getBase64<T extends ArrayBuffer | null | string>(file: File) {
  return new Promise<T>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.addEventListener('load', () => {
      resolve(reader.result as T);
    });
    reader.addEventListener('error', (error) => reject(error));
  });
}

/** 处理图片预览 */
async function handlePreview(file: UploadFile) {
  if (!file.url) {
    file.url = await getBase64<string>(file.raw!);
  }
  previewImage.value = file.url || '';
  previewOpen.value = true;
  previewTitle.value =
    file.name ||
    previewImage.value.slice(
      Math.max(0, previewImage.value.lastIndexOf('/') + 1),
    );
}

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

/** 关闭预览弹窗 */
function handleCancel() {
  previewOpen.value = false;
  previewTitle.value = '';
}

/**
 * 上传前校验
 * @param file 待上传的文件
 * @returns 是否允许上传
 */
async function beforeUpload(file: File) {
  // 检查文件数量限制
  if (limit.value !== undefined && fileList.value!.length >= limit.value) {
    ElMessage.error($t('ui.upload.maxNumber', [limit.value]));
    return false;
  }

  const { maxSize } = props;
  if (!checkFileType(file, imageAccept.value)) {
    ElMessage.error($t('ui.upload.acceptUpload', [acceptLabel.value]));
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

  // 只有在验证通过后才增加计数器
  uploadNumber.value++;
  return true;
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
    handleUploadSuccess(res, options.file as File);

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
function handleUploadSuccess(url: string, file: File) {
  // 删除临时文件
  const index = fileList.value?.findIndex((item) => item.name === file.name);
  if (index !== -1) {
    fileList.value?.splice(index!, 1);
  }

  // 添加到临时上传列表
  uploadList.value.push({
    name: file.name,
    url,
    status: UploadResultStatus.SUCCESS,
    uid: file.name + Date.now(),
  });

  // 检查是否所有文件都上传完成
  if (uploadList.value.length >= uploadNumber.value) {
    fileList.value?.push(...uploadList.value);
    uploadList.value = [];
    uploadNumber.value = 0;

    // 更新值
    const value = getValue();
    isInnerOperate.value = true;
    emit('update:value', value);
    emit('update:modelValue', value);
    emit('change', value);
  }
}

/** 处理上传错误 */
function handleUploadError(error: any) {
  console.error('上传错误:', error);
  // 上传失败时减少计数器
  uploadNumber.value = Math.max(0, uploadNumber.value - 1);
}

/**
 * 获取当前文件列表的值
 * @returns 单图返回单个地址；多图按绑定值的形态返回地址数组或逗号分隔的字符串
 */
function getValue() {
  const list = (fileList.value || [])
    .filter((item) => item?.status === UploadResultStatus.SUCCESS)
    .map((item: any) => item?.url || item?.response);
  if (!props.multiple) {
    return list[0] || '';
  }
  if (isUsingModelValue.value) {
    return Array.isArray(props.modelValue) ? list : list.join(',');
  }
  return Array.isArray(props.value) ? list : list.join(',');
}
</script>

<template>
  <div class="image-upload">
    <ElUpload
      v-bind="$attrs"
      v-model:file-list="fileList"
      :accept="acceptString"
      :before-upload="beforeUpload"
      :http-request="customRequest"
      :disabled="disabled"
      :list-type="listType"
      :limit="limit"
      :multiple="multiple"
      :on-preview="handlePreview"
      :on-remove="handleRemove"
      :class="{
        'upload-limit-reached': limit !== undefined && fileList.length >= limit,
      }"
    >
      <div class="flex flex-col items-center justify-center">
        <IconifyIcon icon="lucide:cloud-upload" :size="24" />
        <div class="mt-2">{{ $t('ui.upload.imgUpload') }}</div>
      </div>
    </ElUpload>
    <div
      v-if="showDescription"
      class="mt-2 flex flex-wrap items-center text-sm"
    >
      请上传
      <template v-if="maxSize > 0">
        不超过
        <span class="mx-1 font-bold text-primary">{{ maxSize }}MB</span>
        的
      </template>
      <span class="mx-1 font-bold text-primary">{{ acceptLabel }}</span>
      格式文件
    </div>
    <ElDialog v-model="previewOpen" :title="previewTitle" @close="handleCancel">
      <img :src="previewImage" alt="" class="w-full" />
    </ElDialog>
  </div>
</template>

<style scoped>
.el-upload--picture-card {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 达到上传限制时隐藏上传按钮 */
.upload-limit-reached :deep(.el-upload--picture-card) {
  display: none;
}

/* 暗色下应用未映射 --el-border-color-darker，虚线边框会沿用浅色值，改用随主题映射的边框色 */
.dark .image-upload {
  --el-border-color-darker: var(--el-border-color);
}
</style>
