<script lang="ts" setup>
import type { QRCodeRenderersOptions } from 'qrcode';

import type { QrcodeLogo } from './types';

import { nextTick, onBeforeUnmount, ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import QRCode from 'qrcode';

defineOptions({ name: 'Qrcode' });

const props = withDefaults(
  defineProps<{
    disabled?: boolean; // 是否过期：显示遮罩，点击遮罩触发 disabledClick
    disabledText?: string; // 过期提示内容
    logo?: QrcodeLogo | string; // logo 地址或配置，只在 canvas 下绘制
    options?: QRCodeRenderersOptions; // qrcode 配置项，覆盖默认的边距、配色和编码宽度
    tag?: 'canvas' | 'img'; // 渲染标签，img 不支持 logo
    text?: string; // 二维码内容，为空时清空画面
    width?: number; // 显示边长（px），也是编码图片的宽度
  }>(),
  {
    disabled: false,
    disabledText: '',
    logo: '',
    options: () => ({}),
    tag: 'canvas',
    text: '',
    width: 200,
  },
);

const emit = defineEmits<{
  click: [event: MouseEvent]; // 点击二维码，点击过期遮罩时不触发
  disabledClick: []; // 点击过期遮罩
  done: [dataUrl: string]; // 生成成功，参数为图片 dataURL
  error: [error: unknown]; // 编码失败、logo 加载失败或 canvas 无法导出
}>();

const DEFAULT_OPTIONS: QRCodeRenderersOptions = {
  margin: 1,
  color: { dark: '#1f2937', light: '#ffffff' },
};

const wrapRef = ref<HTMLCanvasElement | HTMLImageElement>();

// 渲染代次：内容或配置快速变化时，只有最新一次渲染可提交画面、触发 done / error
let renderId = 0;
let isUnmounted = false;
let cancelLogo: (() => void) | undefined; // 取消加载中的 logo（解绑图片回调）

/** 按内容长度选择容错率：内容少用高容错率，内容多用低容错率 */
function getErrorCorrectionLevel(content: string) {
  if (content.length > 36) {
    return 'M';
  }
  return content.length > 16 ? 'Q' : 'H';
}

/** 清空已显示的二维码（canvas 画面、img 地址） */
function clearQrcode(target: HTMLCanvasElement | HTMLImageElement) {
  if (target instanceof HTMLCanvasElement) {
    target.getContext('2d')?.clearRect(0, 0, target.width, target.height);
  } else {
    target.removeAttribute('src');
  }
}

/** 返回绘制圆角矩形路径的方法 */
function canvasRoundRect(ctx: CanvasRenderingContext2D) {
  return (x: number, y: number, w: number, h: number, r: number) => {
    const radius = Math.min(r, Math.min(w, h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
    return ctx;
  };
}

/** 在二维码副本上绘制 logo：logo 加载失败时，调用方仍可使用不带 logo 的二维码 */
function createLogoCode(
  qrCanvas: HTMLCanvasElement,
  isStale: () => boolean,
): Promise<HTMLCanvasElement> {
  const logo: QrcodeLogo =
    typeof props.logo === 'string' ? { src: props.logo } : props.logo;
  const {
    bgColor = '#ffffff',
    borderRadius = 8,
    borderSize = 0.05,
    crossOrigin = 'anonymous',
    logoRadius = 0,
    logoSize = 0.15,
    src = '',
  } = logo;
  const canvas = document.createElement('canvas');
  canvas.width = qrCanvas.width;
  canvas.height = qrCanvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return Promise.resolve(qrCanvas);
  }
  const canvasWidth = canvas.width;
  const logoWidth = canvasWidth * logoSize;
  const logoXY = (canvasWidth * (1 - logoSize)) / 2;
  const logoBgWidth = canvasWidth * (logoSize + borderSize);
  const logoBgXY = (canvasWidth * (1 - logoSize - borderSize)) / 2;
  ctx.drawImage(qrCanvas, 0, 0);
  // logo 底色
  canvasRoundRect(ctx)(
    logoBgXY,
    logoBgXY,
    logoBgWidth,
    logoBgWidth,
    borderRadius,
  );
  ctx.fillStyle = bgColor;
  ctx.fill();

  const image = new Image();
  /** 绘制 logo：有圆角时先画到图案上，再按圆角路径填充 */
  const drawLogo = () => {
    if (!logoRadius) {
      ctx.drawImage(image, logoXY, logoXY, logoWidth, logoWidth);
      return;
    }
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = logoXY + logoWidth;
    patternCanvas.height = logoXY + logoWidth;
    patternCanvas
      .getContext('2d')
      ?.drawImage(image, logoXY, logoXY, logoWidth, logoWidth);
    canvasRoundRect(ctx)(logoXY, logoXY, logoWidth, logoWidth, logoRadius);
    const pattern = ctx.createPattern(patternCanvas, 'no-repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fill();
    }
  };

  // 先绑定回调再设置 src；被新的渲染取消或卸载时解绑回调
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    const detach = () => {
      image.removeEventListener('load', handleLoad);
      image.removeEventListener('error', handleError);
      if (cancelLogo === cancel) {
        cancelLogo = undefined;
      }
    };
    const cancel = () => {
      detach();
      resolve(qrCanvas);
    };
    const handleLoad = () => {
      detach();
      if (isStale()) {
        resolve(qrCanvas);
        return;
      }
      try {
        drawLogo();
        resolve(canvas);
      } catch (error) {
        reject(error);
      }
    };
    const handleError = () => {
      detach();
      reject(new Error(`Qrcode logo load failed: ${src}`));
    };
    cancelLogo = cancel;
    image.addEventListener('load', handleLoad);
    image.addEventListener('error', handleError);
    if (crossOrigin || logoRadius) {
      image.crossOrigin = crossOrigin;
    }
    image.src = src;
  });
}

/** 生成二维码 */
async function initQrcode() {
  const id = ++renderId;
  cancelLogo?.();
  const isStale = () => isUnmounted || id !== renderId;
  try {
    // 等待 tag 切换后的元素挂载
    await nextTick();
    const target = wrapRef.value;
    if (isStale() || !target) {
      return;
    }
    // 空文本：清空旧画面，不触发 done
    if (!props.text) {
      clearQrcode(target);
      return;
    }
    // img、canvas 使用同一份配置：未指定容错率时按内容长度选择
    const options: QRCodeRenderersOptions = {
      ...DEFAULT_OPTIONS,
      errorCorrectionLevel: getErrorCorrectionLevel(props.text),
      width: props.width,
      ...props.options,
    };
    if (target instanceof HTMLImageElement) {
      const url = await QRCode.toDataURL(props.text, options);
      if (isStale()) {
        return;
      }
      target.src = url;
      emit('done', url);
      return;
    }
    // 先绘制到离屏 canvas，确认仍是最新一次渲染后再提交到页面，避免旧渲染覆盖新画面
    let canvas = document.createElement('canvas');
    await QRCode.toCanvas(canvas, props.text, options);
    if (isStale()) {
      return;
    }
    if (props.logo) {
      try {
        canvas = await createLogoCode(canvas, isStale);
      } catch (error) {
        // logo 加载失败：提示错误，仍展示不带 logo 的二维码
        if (isStale()) {
          return;
        }
        emit('error', error);
      }
      if (isStale()) {
        return;
      }
    }
    target.width = canvas.width;
    target.height = canvas.height;
    target.getContext('2d')?.drawImage(canvas, 0, 0);
    // 跨域 logo 污染 canvas 时 toDataURL 会抛出异常，由下方 catch 触发 error
    emit('done', canvas.toDataURL());
  } catch (error) {
    if (!isStale()) {
      emit('error', error);
    }
  }
}

/** 内容、宽度、配置、logo、标签变化时重新生成 */
watch(
  () => [props.text, props.width, props.options, props.logo, props.tag],
  () => {
    void initQrcode();
  },
  { deep: true, immediate: true },
);

/** 卸载 */
onBeforeUnmount(() => {
  isUnmounted = true;
  renderId++;
  cancelLogo?.();
});
</script>

<template>
  <div :style="{ width: `${width}px`, height: `${width}px` }" class="relative">
    <component
      :is="tag"
      ref="wrapRef"
      :alt="tag === 'img' ? 'qrcode' : undefined"
      class="size-full rounded border border-solid border-gray-200"
      @click="emit('click', $event)"
    />
    <!-- 过期遮罩：二维码固定白底，遮罩不随主题变色 -->
    <div
      v-if="disabled"
      class="absolute inset-0 flex cursor-pointer flex-col items-center justify-center rounded bg-white/95 font-bold text-gray-800"
      @click="emit('disabledClick')"
    >
      <IconifyIcon icon="ep:refresh-right" class="size-[30px] text-primary" />
      <div>{{ disabledText }}</div>
    </div>
  </div>
</template>
