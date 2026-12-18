<script lang="ts" setup>
import type { CSSProperties } from 'vue';

import type { CropperAvatarProps, CropperChangeResult } from './types';

import { computed, ref, unref, watch, watchEffect } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';
import { preferences } from '@vben/preferences';

import { ElButton, ElMessage } from 'element-plus';

import cropperModal from './cropper-modal.vue';

defineOptions({ name: 'CropperAvatar' });

const props = withDefaults(defineProps<CropperAvatarProps>(), {
  width: 200,
  value: '',
  showBtn: true,
  btnProps: () => ({}) as any,
  btnText: '',
  size: 5,
});

const emit = defineEmits<{
  change: [result: CropperChangeResult];
  'update:value': [value: string];
}>();

const sourceValue = ref(props.value || ''); // 当前展示的图片 URL
const [CropperModal, modalApi] = useVbenModal({
  connectedComponent: cropperModal,
});

const getWidth = computed(() => `${`${props.width}`.replace(/px/, '')}px`);

const getIconWidth = computed(
  () => `${Number.parseInt(`${props.width}`.replace(/px/, '')) / 2}px`,
);

const getStyle = computed((): CSSProperties => ({ width: unref(getWidth) }));

const getImageWrapperStyle = computed((): CSSProperties => ({
  height: unref(getWidth),
  width: unref(getWidth),
}));

watchEffect(() => {
  sourceValue.value = props.value || '';
});

watch(
  () => sourceValue.value,
  (v: string) => {
    emit('update:value', v);
  },
);

/** 上传成功：回显上传后的 URL，提示后发出 change */
function handleUploadSuccess(result: CropperChangeResult) {
  sourceValue.value = result.data;
  ElMessage.success($t('ui.cropper.uploadSuccess'));
  emit('change', result);
}

/** 打开裁剪弹窗 */
function open() {
  modalApi.open();
}

/** 关闭裁剪弹窗 */
function close() {
  modalApi.close();
}

defineExpose({ close, open });
</script>

<template>
  <!-- 头像容器 -->
  <div class="inline-block text-center" :style="getStyle">
    <!-- 图片包装器 -->
    <div
      class="group relative cursor-pointer overflow-hidden rounded-full border border-gray-200 bg-white"
      :style="getImageWrapperStyle"
      @click="open"
    >
      <!-- 遮罩层 -->
      <div
        class="duration-400 absolute inset-0 flex cursor-pointer items-center justify-center rounded-full bg-black bg-opacity-40 opacity-0 transition-opacity group-hover:opacity-100"
        :style="getImageWrapperStyle"
      >
        <IconifyIcon
          icon="lucide:cloud-upload"
          class="m-auto text-gray-400"
          :style="{
            ...getImageWrapperStyle,
            width: getIconWidth,
            height: getIconWidth,
            lineHeight: getIconWidth,
          }"
        />
      </div>
      <!-- 头像图片 -->
      <img
        :src="sourceValue || preferences.app.defaultAvatar"
        alt="avatar"
        class="h-full w-full object-cover"
      />
    </div>
    <!-- 上传按钮 -->
    <ElButton
      v-if="showBtn"
      class="mx-auto mt-2"
      @click="open"
      v-bind="btnProps"
    >
      {{ btnText ? btnText : $t('ui.cropper.selectImage') }}
    </ElButton>

    <CropperModal
      :size="size"
      :src="sourceValue"
      :upload-api="uploadApi"
      @upload-success="handleUploadSuccess"
    />
  </div>
</template>
