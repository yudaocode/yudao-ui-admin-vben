<script lang="ts" setup>
import type { AiSpeechApi } from '#/api/ai1/creation/speech';

import { computed, ref, watch } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';
import { formatDate } from '@vben/utils';

import { useClipboard } from '@vueuse/core';
import {
  ElButton,
  ElDescriptions,
  ElDescriptionsItem,
  ElMessage,
  ElTag,
} from 'element-plus';

import { getSpeechMy } from '#/api/ai1/creation/speech';
import {
  formatSpeechSize,
  formatSpeechSpeed,
  getSpeechFormatLabel,
  getSpeechVoiceLabel,
} from '#/views/ai1/utils/format';
import {
  AiSpeechStatusEnum,
  AiSpeechStatusLabels,
  canPlaySpeech,
  downloadSpeech,
  isSpeechRunning,
} from '#/views/ai1/utils/speech';

/** AI 语音：详情抽屉 */
defineOptions({ name: 'AiSpeechDetailDrawer' });

const props = withDefaults(
  defineProps<{
    latest?: AiSpeechApi.Speech; // 列表轮询拿到的最新结果：同步更新正在查看的详情
  }>(),
  {
    latest: undefined,
  },
);

const emit = defineEmits<{
  again: [item: AiSpeechApi.Speech];
  play: [item: AiSpeechApi.Speech];
}>();

const loading = ref(false); // 加载中
const detail = ref<AiSpeechApi.Speech>(); // 详情

const statusTagType = computed(() => {
  switch (detail.value?.status) {
    case AiSpeechStatusEnum.FAIL: {
      return 'danger';
    }
    case AiSpeechStatusEnum.SUCCESS: {
      return 'success';
    }
    default: {
      return 'primary';
    }
  }
});

let loadSeq = 0; // 加载序号：关闭或重新打开后，过期的响应不再回填
let targetId: number | undefined; // 当前打开的语音编号：首次加载过程中，列表轮询的结果也能应用

/** 应用最新结果：成功、失败的终态不被旧的生成中结果覆盖 */
function applyDetail(speech: AiSpeechApi.Speech) {
  if (
    detail.value?.id === speech.id &&
    !isSpeechRunning(detail.value) &&
    isSpeechRunning(speech)
  ) {
    return;
  }
  detail.value = speech;
}

const [Drawer, drawerApi] = useVbenDrawer({
  footer: false,
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      loadSeq++;
      targetId = undefined;
      detail.value = undefined;
      loading.value = false;
      return;
    }
    // 打开：只能查看本人的语音
    const data = drawerApi.getData() as { id: number };
    if (!data || !data.id) {
      return;
    }
    targetId = data.id;
    const seq = ++loadSeq;
    loading.value = true;
    try {
      const speech = await getSpeechMy(data.id);
      if (seq !== loadSeq) {
        return;
      }
      applyDetail(speech);
    } catch {
      if (seq === loadSeq) {
        await drawerApi.close();
      }
    } finally {
      if (seq === loadSeq) {
        loading.value = false;
      }
    }
  },
});

/** 列表轮询拿到新结果时，同步更新详情 */
watch(
  () => props.latest,
  (item) => {
    if (item && item.id === targetId) {
      applyDetail(item);
    }
  },
);

/** 再次生成：带入左侧面板，并关闭抽屉 */
function handleAgain() {
  if (detail.value) {
    emit('again', detail.value);
    drawerApi.close();
  }
}

/** 复制朗读文本 */
const { copy, isSupported } = useClipboard({ legacy: true });
async function copyText() {
  if (!detail.value) {
    return;
  }
  if (!isSupported.value) {
    ElMessage.error('复制失败');
    return;
  }
  try {
    await copy(detail.value.inputText);
    ElMessage.success('复制成功');
  } catch {
    ElMessage.error('复制失败');
  }
}
</script>

<template>
  <Drawer title="语音详情" class="w-[480px]">
    <div v-loading="loading" class="min-h-[200px]">
      <template v-if="detail">
        <div class="flex flex-wrap items-center gap-2">
          <ElTag :type="statusTagType">
            {{ AiSpeechStatusLabels[detail.status] || '-' }}
          </ElTag>
          <ElButton
            type="primary"
            size="small"
            :disabled="!canPlaySpeech(detail)"
            @click="emit('play', detail)"
          >
            <IconifyIcon icon="ep:video-play" class="mr-1" /> 播放
          </ElButton>
          <ElButton
            size="small"
            :disabled="!canPlaySpeech(detail)"
            @click="downloadSpeech(detail)"
          >
            <IconifyIcon icon="ep:download" class="mr-1" /> 下载
          </ElButton>
          <ElButton size="small" @click="handleAgain">
            <IconifyIcon icon="ep:refresh-right" class="mr-1" /> 再次生成
          </ElButton>
        </div>
        <div
          v-if="detail.status === AiSpeechStatusEnum.FAIL"
          class="mt-2.5 break-all text-xs text-[var(--el-color-danger)]"
        >
          <IconifyIcon icon="ep:warning-filled" class="mr-0.5 inline" />
          {{ detail.errorMessage || '生成失败' }}
        </div>

        <ElDescriptions :column="1" border size="small" class="mt-4">
          <ElDescriptionsItem label="平台">
            {{
              getDictLabel(DICT_TYPE.AI_PLATFORM, detail.platform) ||
              detail.platform
            }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="模型">
            {{ detail.model }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="音色">
            {{ getSpeechVoiceLabel(detail) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="音频格式">
            {{ getSpeechFormatLabel(detail.format) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="语速">
            {{ formatSpeechSpeed(detail.speed) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="音频大小">
            {{ formatSpeechSize(detail.audioSize) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="创建时间">
            {{ formatDate(detail.createTime, 'YYYY-MM-DD HH:mm:ss') }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="完成时间">
            {{
              detail.finishTime
                ? formatDate(detail.finishTime, 'YYYY-MM-DD HH:mm:ss')
                : '-'
            }}
          </ElDescriptionsItem>
        </ElDescriptions>

        <div class="mb-2 mt-5 flex items-center justify-between">
          <span class="font-bold">朗读文本</span>
          <ElButton link type="primary" @click="copyText">
            <IconifyIcon icon="ep:copy-document" class="mr-0.5" /> 复制
          </ElButton>
        </div>
        <div
          class="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-all rounded bg-[var(--el-fill-color-light)] p-3.5 text-[13px] leading-[22px]"
        >
          {{ detail.inputText }}
        </div>
      </template>
    </div>
  </Drawer>
</template>
