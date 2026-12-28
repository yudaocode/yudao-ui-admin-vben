<script lang="ts" setup>
import type { UploadFile } from 'tdesign-vue-next';

import type { CropendResult, CropperModalProps, CropperType } from './typing';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';
import { dataUrlToBlob, isFunction, isNumber } from '@vben/utils';

import { Avatar, Button, Space, Tooltip, Upload } from 'tdesign-vue-next';

import { message } from '#/adapter/tdesign';

import CropperImage from './cropper.vue';

defineOptions({ name: 'CropperModal' });

const props = withDefaults(defineProps<CropperModalProps>(), {
  circled: true,
  size: 0,
  src: '',
  uploadApi: () => Promise.resolve(),
});

const emit = defineEmits(['uploadSuccess', 'uploadError', 'register']);

let filename = '';
const src = ref(props.src || '');
const previewSource = ref('');
const cropper = ref<CropperType>();

const [Modal, modalApi] = useVbenModal({
  onConfirm: handleOk,
  onOpenChange(isOpen) {
    if (isOpen) {
      // 打开时，进行 loading 加载。后续 CropperImage 组件加载完毕，会自动关闭 loading（通过 handleReady）
      modalLoading(true);
      const img = new Image();
      img.src = src.value;
      img.addEventListener('load', () => {
        modalLoading(false);
      });
      img.addEventListener('error', () => {
        modalLoading(false);
      });
    } else {
      // 关闭时，清空右侧预览
      previewSource.value = '';
      modalLoading(false);
    }
  },
});

function modalLoading(loading: boolean) {
  modalApi.setState({ confirmLoading: loading, loading });
}

/** 选择图片：只在本地读取，不上传 */
function handleBeforeUpload(file: UploadFile) {
  if (
    file &&
    props.size > 0 &&
    isNumber(file.size) &&
    file.size > 1024 * 1024 * props.size
  ) {
    emit('uploadError', { msg: $t('ui.cropper.imageTooBig') });
    return false;
  }
  const reader = new FileReader();
  reader.readAsDataURL(file.raw as Blob);
  src.value = '';
  previewSource.value = '';
  reader.addEventListener('load', (e) => {
    src.value = (e.target?.result as string) ?? '';
    filename = file.name ?? '';
  });
  return false;
}

function handleCropend({ imgBase64 }: CropendResult) {
  previewSource.value = imgBase64;
}

function handleReady(cropperInstance: CropperType) {
  cropper.value = cropperInstance;
  // 画布加载完毕 关闭 loading
  modalLoading(false);
}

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

async function handleOk() {
  const uploadApi = props.uploadApi;
  if (uploadApi && isFunction(uploadApi)) {
    if (!previewSource.value) {
      message.warning('未选择图片');
      return;
    }
    const blob = dataUrlToBlob(previewSource.value);
    // 裁剪结果固定为 PNG（见 cropper.vue 中 canvas.toBlob 的 image/png），文件名后缀必须与内容一致，
    // 否则后端会报不支持的文件类型；直接裁剪已有图片（未重新选择文件）时 filename 为空，使用默认名
    const dotIndex = filename.lastIndexOf('.');
    const baseName = dotIndex > 0 ? filename.slice(0, dotIndex) : filename;
    try {
      modalLoading(true);
      const url = await uploadApi({
        file: blob,
        filename: `${baseName || 'image'}.png`,
        name: 'file',
      });
      emit('uploadSuccess', { data: url, source: previewSource.value });
      await modalApi.close();
    } finally {
      modalLoading(false);
    }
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
            v-if="src"
            :circled="circled"
            :src="src"
            height="300px"
            @cropend="handleCropend"
            @ready="handleReady"
          />
        </div>

        <!-- 工具栏 -->
        <div class="mt-4 flex items-center justify-between">
          <Upload
            :before-upload="handleBeforeUpload"
            :files="[]"
            accept="image/*"
          >
            <Tooltip :content="$t('ui.cropper.selectImage')" placement="bottom">
              <Button size="small" theme="primary">
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:upload" />
                  </div>
                </template>
              </Button>
            </Tooltip>
          </Upload>
          <Space>
            <Tooltip :content="$t('ui.cropper.btn_reset')" placement="bottom">
              <Button
                :disabled="!src"
                size="small"
                theme="primary"
                @click="handlerToolbar('reset')"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:rotate-ccw" />
                  </div>
                </template>
              </Button>
            </Tooltip>
            <Tooltip
              :content="$t('ui.cropper.btn_rotate_left')"
              placement="bottom"
            >
              <Button
                :disabled="!src"
                size="small"
                theme="primary"
                @click="handlerToolbar('rotate', -45)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="ant-design:rotate-left-outlined" />
                  </div>
                </template>
              </Button>
            </Tooltip>
            <Tooltip
              :content="$t('ui.cropper.btn_rotate_right')"
              placement="bottom"
            >
              <Button
                :disabled="!src"
                size="small"
                theme="primary"
                @click="handlerToolbar('rotate', 45)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="ant-design:rotate-right-outlined" />
                  </div>
                </template>
              </Button>
            </Tooltip>
            <Tooltip :content="$t('ui.cropper.btn_scale_x')" placement="bottom">
              <Button
                :disabled="!src"
                size="small"
                theme="primary"
                @click="handlerToolbar('scaleX')"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="vaadin:arrows-long-h" />
                  </div>
                </template>
              </Button>
            </Tooltip>
            <Tooltip :content="$t('ui.cropper.btn_scale_y')" placement="bottom">
              <Button
                :disabled="!src"
                size="small"
                theme="primary"
                @click="handlerToolbar('scaleY')"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="vaadin:arrows-long-v" />
                  </div>
                </template>
              </Button>
            </Tooltip>
            <Tooltip :content="$t('ui.cropper.btn_zoom_in')" placement="bottom">
              <Button
                :disabled="!src"
                size="small"
                theme="primary"
                @click="handlerToolbar('zoom', 0.1)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:zoom-in" />
                  </div>
                </template>
              </Button>
            </Tooltip>
            <Tooltip
              :content="$t('ui.cropper.btn_zoom_out')"
              placement="bottom"
            >
              <Button
                :disabled="!src"
                size="small"
                theme="primary"
                @click="handlerToolbar('zoom', -0.1)"
              >
                <template #icon>
                  <div class="flex items-center justify-center">
                    <IconifyIcon icon="lucide:zoom-out" />
                  </div>
                </template>
              </Button>
            </Tooltip>
          </Space>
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
            <Avatar :src="previewSource" size="large" />
            <Avatar size="48" :src="previewSource" />
            <Avatar size="64" :src="previewSource" />
            <Avatar size="80" :src="previewSource" />
          </div>
        </template>
      </div>
    </div>
  </Modal>
</template>
