<script lang="ts" setup>
import type { ComponentInternalInstance } from 'vue';

import type { VerificationProps } from './typing';

import {
  getCurrentInstance,
  nextTick,
  onMounted,
  reactive,
  ref,
  toRefs,
} from 'vue';

import { IconifyIcon } from '@vben/icons';
import { $t } from '@vben/locales';

import { AES } from '@vben-core/shared/utils';

import { resetSize } from './utils/util';

/**
 * VerifyPictureWord
 * @description 输入文字
 */

defineOptions({
  name: 'VerifyPictureWord',
});

const props = withDefaults(defineProps<VerificationProps>(), {
  barSize: () => ({
    height: '40px',
    width: '310px',
  }),
  captchaType: 'pictureWord',
  imgSize: () => ({
    height: '155px',
    width: '310px',
  }),
  mode: 'fixed',
  space: 5,
});

const emit = defineEmits(['onSuccess', 'onError', 'onClose', 'onReady']);

const { captchaType, mode, checkCaptchaApi, getCaptchaApi } = toRefs(props);
const { proxy } = getCurrentInstance() as ComponentInternalInstance;
const secretKey = ref(); // 后端返回的 aes 加密秘钥
const userCode = ref(''); // 用户输入的验证码，原样放在 pointJson 中，无需加密
const verificationCodeImg = ref(); // 后端获取到的验证码图片
const backToken = ref(); // 后端返回的 token 值
const setSize = reactive({
  barHeight: 0,
  barWidth: 0,
  imgHeight: 0,
  imgWidth: 0,
});
const text = ref();
const barAreaColor = ref('#000');
const barAreaBorderColor = ref('#ddd');
const showRefresh = ref(true);
const checking = ref(false);

function init() {
  // 加载页面
  getPicture();
  nextTick(() => {
    const { barHeight, barWidth, imgHeight, imgWidth } = resetSize(proxy);
    setSize.imgHeight = imgHeight;
    setSize.imgWidth = imgWidth;
    setSize.barHeight = barHeight;
    setSize.barWidth = barWidth;
    emit('onReady', proxy);
  });
}

onMounted(() => {
  // 禁止拖拽
  init();
  proxy?.$el?.addEventListener('selectstart', () => {
    return false;
  });
});

function submit() {
  if (checking.value) {
    return;
  }
  checking.value = true;
  // 发送后端请求
  const captchaVerification = secretKey.value
    ? AES.encrypt(`${backToken.value}---${userCode.value}`, secretKey.value)
    : `${backToken.value}---${userCode.value}`;
  const data = {
    captchaType: captchaType.value,
    pointJson: userCode.value,
    token: backToken.value,
  };
  checkCaptchaApi
    ?.value?.(data)
    .then((response: any) => {
      const res = response.data;
      if (res.repCode === '0000') {
        barAreaColor.value = '#4cae4c';
        barAreaBorderColor.value = '#5cb85c';
        text.value = $t('ui.captcha.sliderSuccessText');
        if (mode.value === 'pop') {
          setTimeout(() => {
            emit('onClose');
            refresh();
          }, 1500);
        }
        emit('onSuccess', { captchaVerification });
      } else {
        emit('onError', proxy);
        barAreaColor.value = '#d9534f';
        barAreaBorderColor.value = '#d9534f';
        text.value = $t('ui.captcha.sliderRotateFailTip');
        setTimeout(() => {
          refresh();
        }, 700);
      }
    })
    .finally(() => {
      checking.value = false;
    });
}

async function refresh() {
  barAreaColor.value = '#000';
  barAreaBorderColor.value = '#ddd';
  checking.value = false;
  userCode.value = '';
  await getPicture();
  showRefresh.value = true;
}

// 请求验证码图片
async function getPicture() {
  const data = {
    captchaType: captchaType.value,
  };
  const res = await getCaptchaApi?.value?.(data);

  if (res?.data?.repCode === '0000') {
    verificationCodeImg.value = `data:image/png;base64,${res?.data?.repData?.originalImageBase64}`;
    backToken.value = res.data.repData.token;
    secretKey.value = res.data.repData.secretKey;
    text.value = $t('ui.captcha.inputCode');
  } else {
    text.value = res?.data?.repMsg;
  }
}

defineExpose({
  init,
  refresh,
});
</script>

<template>
  <div style="position: relative">
    <div class="verify-img-out">
      <div
        :style="{
          width: setSize.imgWidth,
          height: setSize.imgHeight,
          'background-size': `${setSize.imgWidth} ${setSize.imgHeight}`,
          'margin-bottom': `${space}px`,
        }"
        class="verify-img-panel"
      >
        <div
          v-show="showRefresh"
          class="verify-refresh"
          style="z-index: 3"
          @click="refresh"
        >
          <IconifyIcon icon="lucide:refresh-ccw" class="mr-2 size-5" />
        </div>
        <img
          :src="verificationCodeImg"
          alt=""
          style="display: block; width: 100%; height: 100%; cursor: pointer"
          @click="refresh"
        />
      </div>
    </div>
    <div
      :style="{
        width: setSize.imgWidth,
        color: barAreaColor,
        'border-color': barAreaBorderColor,
      }"
      class="verify-bar-area"
    >
      <div class="verify-msg">{{ text }}</div>
      <div :style="{ 'line-height': barSize.height }">
        <input
          v-model="userCode"
          class="h-8 w-[200px] rounded border border-[#ddd] px-2 text-center text-black outline-none"
          type="text"
          @keydown.enter.prevent="submit"
        />
      </div>
      <button
        :disabled="checking"
        class="verify-btn mb-2.5"
        type="button"
        @click="submit"
      >
        {{ $t('ui.captcha.confirm') }}
      </button>
    </div>
  </div>
</template>
