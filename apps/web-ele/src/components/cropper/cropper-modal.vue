<script lang="ts" setup>
import type {
  CropendResult,
  Cropper,
  CropperChangeResult,
  CropperUploadParams,
} from './types';

import { ref, shallowRef } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';
import { dataUrlToBlob } from '@vben/utils';

import {
  ElAvatar,
  ElButton,
  ElMessage,
  ElSpace,
  ElTooltip,
  ElUpload,
} from 'element-plus';

import CropperImage from './cropper.vue';

defineOptions({ name: 'CropperModal' });

const props = withDefaults(
  defineProps<{
    circled?: boolean; // 导出圆形图片
    size?: number; // 所选图片大小上限，单位 MB，0 表示不限制
    src?: string; // 打开时载入的图片，一般是当前头像 URL
    uploadApi: (params: CropperUploadParams) => Promise<string>; // 上传裁剪结果并返回图片 URL
  }>(),
  { circled: true, size: 0, src: '' },
);

const emit = defineEmits<{ uploadSuccess: [result: CropperChangeResult] }>();

const imageSrc = ref(''); // 裁剪区当前载入的图片
const cropperKey = ref(0); // 每次打开时递增，重建裁剪区
const previewSource = ref(''); // 裁剪结果的 PNG dataURL，为空表示还没有可上传的图片
const cropper = shallowRef<Cropper>();
let filename = ''; // 所选文件的原名，没有重新选图时为空

const [Modal, modalApi] = useVbenModal({
  onConfirm: handleOk,
  onOpenChange(isOpen) {
    if (isOpen) {
      // 打开时载入当前图片，清掉上一次的选择和预览
      filename = '';
      loadImage(props.src);
    } else {
      previewSource.value = '';
      modalLoading(false);
    }
  },
});

/** 设置弹窗加载状态 */
function modalLoading(loading: boolean) {
  modalApi.setState({ confirmLoading: loading, loading });
}

/** 载入图片并重建裁剪区；有图片时显示 loading，直到 ready 或加载失败 */
function loadImage(source: string) {
  imageSrc.value = source;
  previewSource.value = '';
  cropper.value = undefined;
  cropperKey.value++;
  modalLoading(!!source);
}

/** 选择图片：只在本地读取，不上传 */
function handleBeforeUpload(file: File) {
  if (props.size > 0 && file.size > 1024 * 1024 * props.size) {
    ElMessage.warning($t('ui.cropper.imageTooBig'));
    return false;
  }
  const reader = new FileReader();
  reader.addEventListener('load', (e) => {
    loadImage((e.target?.result as string) ?? '');
    filename = file.name;
  });
  reader.readAsDataURL(file);
  return false;
}

/** 裁剪结束时更新预览图 */
function handleCropend({ imgBase64 }: CropendResult) {
  previewSource.value = imgBase64;
}

/** 保存裁剪器实例并结束加载 */
function handleReady(cropperInstance: Cropper) {
  cropper.value = cropperInstance;
  modalLoading(false);
}

/** 图片加载失败（如跨域图片没有 CORS 响应头）时清空预览，确认时按未选择图片处理 */
function handleCropendError() {
  previewSource.value = '';
  modalLoading(false);
}

/** 执行工具栏操作 */
function handlerToolbar(event: string, arg?: number) {
  if (!cropper.value) {
    return;
  }
  const cropperImage = cropper.value.getCropperImage();
  const cropperSelection = cropper.value.getCropperSelection();
  switch (event) {
    case 'reset': {
      cropperImage?.$resetTransform();
      // 重置变换后图片贴在左上角，重新居中
      cropperImage?.$center('contain');
      cropperSelection?.$reset();
      break;
    }
    case 'rotate': {
      cropperImage?.$rotate(`${arg}deg`);
      break;
    }
    case 'scaleX': {
      // 2.x 的 $scale 与当前矩阵相乘，每次传 -1 就是翻转一次
      cropperImage?.$scale(-1, 1);
      break;
    }
    case 'scaleY': {
      cropperImage?.$scale(1, -1);
      break;
    }
    case 'zoom': {
      cropperImage?.$zoom(arg!);
      break;
    }
  }
}

/** 确认：上传裁剪结果，成功后发出 uploadSuccess 并关闭；失败时保持打开，错误由请求层提示 */
async function handleOk() {
  if (!previewSource.value) {
    ElMessage.warning('未选择图片');
    return;
  }
  // 裁剪结果固定为 PNG，文件名后缀必须与内容一致
  const dotIndex = filename.lastIndexOf('.');
  const baseName = dotIndex > 0 ? filename.slice(0, dotIndex) : filename;
  const uploadFilename = `${baseName || 'image'}.png`;
  const source = previewSource.value;
  modalLoading(true);
  try {
    const url = await props.uploadApi({
      file: dataUrlToBlob(source),
      filename: uploadFilename,
      name: 'file',
    });
    emit('uploadSuccess', { data: url, filename: uploadFilename, source });
    await modalApi.close();
  } finally {
    modalLoading(false);
  }
}
</script>

<template>
  <Modal
    v-bind="$attrs"
    :confirm-text="$t('ui.cropper.okText')"
    :fullscreen-button="false"
    :title="$t('ui.cropper.modalTitle')"
    class="w-2/3"
  >
    <div class="flex h-96">
      <!-- 左侧区域 -->
      <div class="h-full w-3/5">
        <!-- 裁剪器容器 -->
        <div
          class="relative h-[300px] bg-gradient-to-b from-neutral-50 to-neutral-200"
        >
          <CropperImage
            v-if="imageSrc"
            :key="cropperKey"
            :circled="circled"
            :crossorigin="
              imageSrc.startsWith('data:') ? undefined : 'anonymous'
            "
            :src="imageSrc"
            height="300px"
            @cropend="handleCropend"
            @cropend-error="handleCropendError"
            @ready="handleReady"
          />
        </div>

        <!-- 工具栏 -->
        <div class="mt-4 flex items-center justify-between">
          <ElUpload
            :before-upload="handleBeforeUpload"
            :file-list="[]"
            accept="image/*"
          >
            <ElTooltip
              :content="$t('ui.cropper.selectImage')"
              placement="bottom"
            >
              <ElButton size="small" type="primary">
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:upload" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
          </ElUpload>
          <ElSpace>
            <ElTooltip :content="$t('ui.cropper.btn_reset')" placement="bottom">
              <ElButton
                :disabled="!imageSrc"
                size="small"
                type="primary"
                @click="handlerToolbar('reset')"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:rotate-ccw" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
            <ElTooltip
              :content="$t('ui.cropper.btn_rotate_left')"
              placement="bottom"
            >
              <ElButton
                :disabled="!imageSrc"
                size="small"
                type="primary"
                @click="handlerToolbar('rotate', -45)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="ant-design:rotate-left-outlined" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
            <ElTooltip
              :content="$t('ui.cropper.btn_rotate_right')"
              placement="bottom"
            >
              <ElButton
                :disabled="!imageSrc"
                size="small"
                type="primary"
                @click="handlerToolbar('rotate', 45)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="ant-design:rotate-right-outlined" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
            <ElTooltip
              :content="$t('ui.cropper.btn_scale_x')"
              placement="bottom"
            >
              <ElButton
                :disabled="!imageSrc"
                size="small"
                type="primary"
                @click="handlerToolbar('scaleX')"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="vaadin:arrows-long-h" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
            <ElTooltip
              :content="$t('ui.cropper.btn_scale_y')"
              placement="bottom"
            >
              <ElButton
                :disabled="!imageSrc"
                size="small"
                type="primary"
                @click="handlerToolbar('scaleY')"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="vaadin:arrows-long-v" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
            <ElTooltip
              :content="$t('ui.cropper.btn_zoom_in')"
              placement="bottom"
            >
              <ElButton
                :disabled="!imageSrc"
                size="small"
                type="primary"
                @click="handlerToolbar('zoom', 0.1)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:zoom-in" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
            <ElTooltip
              :content="$t('ui.cropper.btn_zoom_out')"
              placement="bottom"
            >
              <ElButton
                :disabled="!imageSrc"
                size="small"
                type="primary"
                @click="handlerToolbar('zoom', -0.1)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:zoom-out" />
                  </div>
                </template>
              </ElButton>
            </ElTooltip>
          </ElSpace>
        </div>
      </div>

      <!-- 右侧区域 -->
      <div class="h-full w-2/5">
        <!-- 预览区域 -->
        <div
          class="mx-auto h-56 w-56 overflow-hidden rounded-full border border-gray-200"
        >
          <img
            v-if="previewSource"
            :alt="$t('ui.cropper.preview')"
            :src="previewSource"
            class="h-full w-full object-cover"
          />
        </div>
        <!-- 头像组合预览 -->
        <template v-if="previewSource">
          <div
            class="mt-2 flex items-center justify-around border-t border-gray-200 pt-2"
          >
            <ElAvatar :src="previewSource" size="large" />
            <ElAvatar :size="48" :src="previewSource" />
            <ElAvatar :size="64" :src="previewSource" />
            <ElAvatar :size="80" :src="previewSource" />
          </div>
        </template>
      </div>
    </div>
  </Modal>
</template>
