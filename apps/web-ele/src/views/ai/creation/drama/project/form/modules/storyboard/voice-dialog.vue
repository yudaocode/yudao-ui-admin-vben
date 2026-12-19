<!-- AI 短剧：镜头声音；发言角色可手动指定，预览生成视频时带上的样音、参考音频 -->
<script lang="ts" setup>
import type { AiDramaProjectDetailRespVO } from '#/api/ai/creation/drama/project';
import type {
  AiDramaStoryboardRespVO,
  AiDramaStoryboardVoiceRespVO,
} from '#/api/ai/creation/drama/storyboard';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import {
  ElButton,
  ElDivider,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElMessage,
  ElOption,
  ElSelect,
  ElTag,
} from 'element-plus';

import {
  getDramaStoryboardVoice,
  updateDramaStoryboardSpeakers,
} from '#/api/ai/creation/drama/storyboard';

defineOptions({ name: 'AiDramaVoiceDialog' });

const props = defineProps<{ detail: AiDramaProjectDetailRespVO }>();
const emit = defineEmits<{ success: [] }>();

const loading = ref(false);
const saving = ref(false);
const storyboard = ref<AiDramaStoryboardRespVO>();
const voice = ref<AiDramaStoryboardVoiceRespVO>();
const speakerIds = ref<number[]>([]); // 手动指定的发言角色

const characterOptions = computed(() =>
  props.detail.characters.map((item) => ({ label: item.name, value: item.id })),
);

const [Modal, modalApi] = useVbenModal({});

/** 加载镜头声音 */
async function loadVoice() {
  loading.value = true;
  try {
    voice.value = await getDramaStoryboardVoice(storyboard.value!.id);
    speakerIds.value = voice.value.explicit
      ? voice.value.speakers.map((item) => item.characterId)
      : [];
  } finally {
    loading.value = false;
  }
}

/** 打开弹窗 */
async function open(row: AiDramaStoryboardRespVO) {
  storyboard.value = row;
  voice.value = undefined;
  modalApi.open();
  await loadVoice();
}

/** 保存发言角色 */
async function save(characterIds?: number[]) {
  saving.value = true;
  try {
    await updateDramaStoryboardSpeakers({
      id: storyboard.value!.id,
      characterIds,
    });
    ElMessage.success('已保存');
    emit('success');
    await loadVoice();
  } finally {
    saving.value = false;
  }
}

/** 保存：未选择角色时按自动识别 */
function handleSave() {
  return save(speakerIds.value.length > 0 ? speakerIds.value : undefined);
}

/** 恢复自动识别 */
function handleAuto() {
  speakerIds.value = [];
  return save(undefined);
}

/** 供父组件打开弹窗 */
defineExpose({ open });
</script>

<template>
  <Modal :title="`镜头声音 · #${storyboard?.sceneNo ?? ''}`" class="w-[720px]">
    <div v-loading="loading">
      <ElForm label-width="100px">
        <ElFormItem label="发言角色">
          <ElSelect
            v-model="speakerIds"
            multiple
            placeholder="为空时按台词自动识别"
            class="w-full"
          >
            <ElOption
              v-for="item in characterOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
          <div class="text-muted-foreground text-xs">
            {{
              voice?.explicit ? '当前为手动指定' : '当前按台词自动识别'
            }}；按顺序对应参考音频的编号
          </div>
        </ElFormItem>
      </ElForm>
      <ElDivider content-position="left">生成视频时使用</ElDivider>
      <ElEmpty
        v-if="!voice?.speakers.length && !voice?.referenceAudios.length"
        description="没有发言角色和参考音频"
      />
      <div
        v-for="item in voice?.speakers || []"
        :key="item.characterId"
        class="mb-2"
      >
        <span class="font-medium">{{ item.name }}</span>
        <span class="text-muted-foreground ml-2 text-xs">
          {{ item.voiceDescription || '未设置声音描述' }}
        </span>
        <ElTag v-if="!item.sampleAudioUrl" type="warning" class="ml-2">
          未选用样音
        </ElTag>
      </div>
      <div
        v-for="item in voice?.referenceAudios || []"
        :key="item.url"
        class="mb-2 flex items-center gap-2"
      >
        <span class="w-[220px] text-xs">{{ item.description }}</span>
        <audio
          :src="item.url"
          controls
          preload="none"
          class="h-8 flex-1"
        ></audio>
      </div>
      <div class="text-muted-foreground text-xs leading-[18px]">
        声音描述作为文字写入视频提示词（当前语音合成只支持选择音色，不支持按描述设计音色）；参考音频只在不使用起始帧、且视频模型支持参考生视频时提交，模型不支持时自动去掉
      </div>
    </div>
    <template #footer>
      <ElButton :disabled="saving" @click="handleAuto">恢复自动识别</ElButton>
      <ElButton type="primary" :loading="saving" @click="handleSave">
        保存
      </ElButton>
    </template>
  </Modal>
</template>
