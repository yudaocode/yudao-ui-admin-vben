<script lang="ts" setup>
import { reactive, toRef, watch } from 'vue';

import { useQRCode } from '@vueuse/integrations/useQRCode';

defineOptions({ name: 'Qrcode' });

const props = withDefaults(
  defineProps<{
    text: string;
    width?: number; // 显示边长（px），也是编码图片的宽度
  }>(),
  { width: 160 },
);

const emit = defineEmits<{ done: [dataUrl: string] }>();

const qrcode = useQRCode(
  toRef(props, 'text'),
  reactive({
    margin: 1,
    width: toRef(props, 'width'),
    color: { dark: '#1f2937', light: '#ffffff' },
  }),
); // useQRCode 只在 text 变化时重新编码，编码时读取当前 width；只改 width 时按新尺寸显示原图

watch(
  qrcode,
  (dataUrl) => {
    if (dataUrl) {
      emit('done', dataUrl);
    }
  },
  { immediate: true },
);
</script>

<template>
  <img
    :src="qrcode"
    :style="{ width: `${width}px`, height: `${width}px` }"
    alt="qrcode"
    class="rounded border border-solid border-gray-200"
  />
</template>
