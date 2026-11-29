<script lang="ts" setup>
import { computed, onUnmounted, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';
import { formatFileSize, getFileIcon, getFileNameFromUrl } from '@vben/utils';

import { Button, message, Progress } from 'ant-design-vue';

import { useUpload } from '#/components/upload/use-upload';

/** AI 会话的附件上传：按钮 + 悬停文件列表；v-model 是已上传的地址 */
defineOptions({ name: 'AiSessionFileUpload' });

const props = withDefaults(
  defineProps<{
    acceptTypes?: string; // 可选的文件类型
    disabled?: boolean; // 是否禁用
    limit?: number; // 最多附件数
    maxSize?: number; // 单个文件大小上限，单位：MB
  }>(),
  {
    limit: 5,
    maxSize: 10,
    acceptTypes:
      '.jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx,.csv,.md',
    disabled: false,
  },
);

const modelValue = defineModel<string[]>({ default: () => [] }); // 已上传的地址

interface FileItem {
  name: string; // 文件名
  size?: number; // 回填的附件（如编辑后重发）没有大小
  url?: string; // 已上传的地址
  uploading?: boolean; // 是否上传中
  progress?: number; // 上传进度
  raw?: File; // 原始文件
}

const fileInputRef = ref<HTMLInputElement>(); // 隐藏的文件输入框
const fileList = ref<FileItem[]>([]); // 文件列表：含上传中的文件，v-model 是其中已上传的地址
const uploading = computed(() => fileList.value.some((item) => item.uploading)); // 是否有文件上传中
const showTooltip = ref(false); // 是否展示悬停文件列表
let hideTimer: ReturnType<typeof setTimeout> | undefined; // 隐藏延迟定时器
const { httpRequest } = useUpload();

/** 已上传的地址 */
function getUploadedUrls() {
  return fileList.value
    .map((item) => item.url)
    .filter((url): url is string => !!url);
}

/** 监听 v-model 变化：外部回填或清空附件时（如编辑后重发、发送后清空），按地址重建文件列表 */
watch(
  modelValue,
  (urls) => {
    const uploadedUrls = getUploadedUrls();
    // 自己发出的更新，文件列表已是最新
    if (
      urls.length === uploadedUrls.length &&
      urls.every((url, i) => url === uploadedUrls[i])
    ) {
      return;
    }
    fileList.value = urls.map(
      (url) =>
        fileList.value.find((item) => item.url === url) || {
          name: getFileNameFromUrl(url),
          url,
        },
    );
  },
  { immediate: true, deep: true },
);

/** 触发文件选择 */
function triggerFileInput() {
  fileInputRef.value?.click();
}

/** 显示悬停文件列表 */
function showTooltipHandler() {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = undefined;
  }
  showTooltip.value = true;
}

/** 隐藏悬停文件列表：延迟 300ms，便于鼠标移入列表 */
function hideTooltipHandler() {
  hideTimer = setTimeout(() => {
    showTooltip.value = false;
    hideTimer = undefined;
  }, 300);
}

/** 处理文件选择 */
function handleFileSelect(event: Event) {
  const target = event.target as HTMLInputElement;
  const files = [...(target.files || [])];
  if (files.length === 0) {
    return;
  }
  // 检查总文件数是否超过限制
  if (files.length + fileList.value.length > props.limit) {
    message.error(`最多只能上传 ${props.limit} 个文件`);
    target.value = '';
    return;
  }
  // 处理每个文件
  files.forEach((file) => {
    if (file.size > props.maxSize * 1024 * 1024) {
      message.error(`文件 ${file.name} 大小超过 ${props.maxSize}MB`);
      return;
    }
    fileList.value.push({
      name: file.name,
      size: file.size,
      uploading: true,
      progress: 0,
      raw: file,
    });
    // 立即开始上传；取回响应式对象，保证进度、状态更新到视图
    uploadFile(fileList.value[fileList.value.length - 1]!);
  });
  // 清空 input 值，允许重复选择相同文件
  target.value = '';
}

/** 上传文件 */
async function uploadFile(fileItem: FileItem) {
  // 模拟上传进度
  const progressInterval = setInterval(() => {
    if ((fileItem.progress || 0) < 90) {
      fileItem.progress = (fileItem.progress || 0) + Math.random() * 10;
    }
  }, 100);
  try {
    const response: any = await httpRequest(fileItem.raw!);
    // 兼容前端直传 { url } 与后端上传直接返回地址
    const url = typeof response === 'string' ? response : response?.url;
    if (!url) {
      throw new Error('上传返回的地址无效');
    }
    fileItem.uploading = false;
    fileItem.progress = 100;
    fileItem.url = url;
    // 上传期间文件列表已被外部重建时，不再回填
    if (fileList.value.includes(fileItem)) {
      updateModelValue();
    }
  } catch {
    message.error(`文件 ${fileItem.name} 上传失败`);
    // 移除上传失败的文件
    const index = fileList.value.indexOf(fileItem);
    if (index !== -1) {
      fileList.value.splice(index, 1);
    }
  } finally {
    clearInterval(progressInterval);
  }
}

/** 删除文件 */
function removeFile(index: number) {
  fileList.value.splice(index, 1);
  updateModelValue();
}

/** 更新 v-model */
function updateModelValue() {
  modelValue.value = getUploadedUrls();
}

defineExpose({ uploading }); // 提供 uploading 状态，上传中时不允许发送

onUnmounted(() => {
  if (hideTimer) {
    clearTimeout(hideTimer);
  }
});
</script>

<template>
  <div
    class="relative inline-block"
    @mouseenter="showTooltipHandler"
    @mouseleave="hideTooltipHandler"
  >
    <!-- 文件上传按钮 -->
    <Button
      type="text"
      shape="circle"
      class="relative flex items-center justify-center"
      :class="{ '!text-primary': fileList.length > 0 }"
      :title="fileList.length >= limit ? `最多 ${limit} 个附件` : '添加附件'"
      aria-label="添加附件"
      :disabled="disabled || fileList.length >= limit"
      @click="triggerFileInput"
    >
      <IconifyIcon icon="lucide:paperclip" class="size-4" />
      <!-- 文件数量徽章 -->
      <span
        v-if="fileList.length > 0"
        class="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-lg bg-red-500 px-1 text-[10px] font-medium leading-none text-white"
      >
        {{ fileList.length }}
      </span>
    </Button>

    <!-- 隐藏的文件输入框 -->
    <input
      ref="fileInputRef"
      type="file"
      multiple
      class="hidden"
      :accept="acceptTypes"
      @change="handleFileSelect"
    />

    <!-- 悬停显示的文件列表 -->
    <div
      v-if="fileList.length > 0 && showTooltip"
      class="absolute bottom-[calc(100%+8px)] right-0 z-[1000] w-max min-w-[min(240px,calc(100vw-32px))] max-w-[min(320px,calc(100vw-32px))] rounded-lg border border-border bg-popover p-2 shadow-lg"
      @mouseenter="showTooltipHandler"
      @mouseleave="hideTooltipHandler"
    >
      <div class="max-h-[200px] overflow-y-auto">
        <div
          v-for="(file, index) in fileList"
          :key="index"
          class="mb-1 flex items-center justify-between rounded-md bg-accent p-2 text-xs last:mb-0"
          :class="{ 'opacity-70': file.uploading }"
        >
          <div class="flex min-w-0 flex-1 items-center">
            <IconifyIcon
              :icon="getFileIcon(file.name)"
              class="mr-2 size-4 flex-shrink-0 text-primary"
            />
            <span class="mr-1 flex-1 truncate font-medium">
              {{ file.name }}
            </span>
            <span
              v-if="file.size !== undefined"
              class="flex-shrink-0 text-[11px] text-muted-foreground"
            >
              ({{ formatFileSize(file.size) }})
            </span>
          </div>
          <div class="ml-2 flex flex-shrink-0 items-center gap-1">
            <Progress
              v-if="file.uploading"
              :percent="Math.round(file.progress || 0)"
              :show-info="false"
              size="small"
              class="!m-0 w-[60px]"
            />
            <Button
              v-else-if="!disabled"
              type="link"
              danger
              size="small"
              @click="removeFile(index)"
            >
              <IconifyIcon icon="lucide:x" class="size-3" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
