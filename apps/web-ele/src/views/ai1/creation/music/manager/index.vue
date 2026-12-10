<!-- 音乐生成管理列表页 -->
<script lang="ts" setup>
import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { AiMusicRespVO } from '#/api/ai1/creation/music';

import { onBeforeUnmount, onDeactivated, ref } from 'vue';

import { confirm, DocAlert, Page } from '@vben/common-ui';
import {
  AiMusicStatusEnum,
  DICT_TYPE,
  isAiMusicRunning,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  ElImage,
  ElLink,
  ElMessage,
  ElPopover,
  ElProgress,
} from 'element-plus';

import { TableAction, useVbenVxeGrid } from '#/adapter/vxe-table';
import { getMusicPage, updateMusic } from '#/api/ai1/creation/music';
import { DictTag } from '#/components/dict-tag';
import { $t } from '#/locales';
import { getMusicTitle } from '#/views/ai1/utils/format';

import { useGridColumns, useGridFormSchema } from './data';

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiMusicRespVO) {
  const newStatus = !row.publicStatus;
  try {
    await confirm(`确认要将该音乐设为【${newStatus ? '公开' : '不公开'}】吗？`);
  } catch {
    return;
  }
  await updateMusic({ id: row.id, publicStatus: newStatus });
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.query();
}

const audioRef = ref<HTMLAudioElement>(); // 试听：同一时间只播放一首
const playingId = ref<number>(); // 正在播放的音乐编号

/** 是否可播放：已完成且有音频 */
function canPlay(row: AiMusicRespVO) {
  return row.status === AiMusicStatusEnum.SUCCESS && !!row.audioUrl;
}

/** 播放 / 暂停 */
function handlePlay(row: AiMusicRespVO) {
  const audio = audioRef.value;
  if (!audio || !canPlay(row)) {
    return;
  }
  if (playingId.value === row.id) {
    audio.pause();
    return;
  }
  audio.src = row.audioUrl!;
  audio
    .play()
    .then(() => (playingId.value = row.id))
    .catch(() => ElMessage.error('音频加载失败'));
}

function stopPlay() {
  audioRef.value?.pause();
}

const [Grid, gridApi] = useVbenVxeGrid({
  formOptions: {
    schema: useGridFormSchema(),
  },
  gridOptions: {
    columns: useGridColumns(),
    height: 'auto',
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async ({ page }, formValues) => {
          return await getMusicPage({
            pageNo: page.currentPage,
            pageSize: page.pageSize,
            ...formValues,
          });
        },
      },
    },
    cellConfig: {
      height: 64, // 音乐列含 42px 封面与「查看歌词」两行，默认行高会裁切
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    toolbarConfig: {
      refresh: true,
      search: true,
    },
  } as VxeTableGridOptions<AiMusicRespVO>,
});

onBeforeUnmount(stopPlay);
onDeactivated(stopPlay);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="AI 音乐生成" url="https://doc.iocoder.cn/ai/music/" />
    </template>
    <Grid table-title="音乐生成管理列表">
      <template #music="{ row }">
        <div class="flex items-center gap-2 py-1">
          <div
            class="relative size-[42px] flex-shrink-0 overflow-hidden rounded bg-[var(--el-fill-color)]"
            :class="{ 'cursor-pointer': canPlay(row) }"
            @click="handlePlay(row)"
          >
            <ElImage
              v-if="row.coverUrl"
              :src="row.coverUrl"
              fit="cover"
              class="size-full"
            />
            <div
              v-if="isAiMusicRunning(row.status)"
              class="absolute inset-0 flex items-center justify-center bg-white/70"
            >
              <IconifyIcon
                icon="ep:loading"
                class="animate-spin text-[var(--el-color-primary)]"
              />
            </div>
            <div
              v-else-if="row.status === AiMusicStatusEnum.FAIL"
              class="absolute inset-0 flex items-center justify-center bg-white/80"
            >
              <IconifyIcon
                icon="ep:warning-filled"
                class="text-[var(--el-color-danger)]"
              />
            </div>
            <div
              v-else-if="canPlay(row)"
              class="absolute inset-0 flex items-center justify-center bg-black/25 text-white"
            >
              <IconifyIcon
                :icon="
                  playingId === row.id ? 'ep:video-pause' : 'ep:video-play'
                "
              />
            </div>
          </div>
          <div class="min-w-0 flex-1">
            <div class="truncate" :title="getMusicTitle(row.title)">
              {{ getMusicTitle(row.title) }}
            </div>
            <ElPopover
              v-if="row.lyric"
              placement="right"
              :width="360"
              trigger="click"
            >
              <template #reference>
                <ElLink type="primary" underline="never" class="!text-xs">
                  查看歌词
                </ElLink>
              </template>
              <div
                class="max-h-[360px] overflow-y-auto whitespace-pre-wrap text-[13px] leading-5"
              >
                {{ row.lyric }}
              </div>
            </ElPopover>
            <span
              v-else
              class="text-xs text-[var(--el-text-color-placeholder)]"
            >
              -
            </span>
          </div>
        </div>
      </template>
      <template #status="{ row }">
        <DictTag :type="DICT_TYPE.AI_MUSIC_STATUS" :value="row.status" />
        <ElProgress
          v-if="isAiMusicRunning(row.status)"
          :percentage="row.progress || 0"
          :stroke-width="5"
          :show-text="false"
          class="mt-1"
        />
      </template>
      <template #errorMessage="{ row }">
        <span
          v-if="row.status === AiMusicStatusEnum.FAIL"
          class="text-[var(--el-color-danger)]"
        >
          {{ row.errorMessage || '-' }}
        </span>
        <span v-else>-</span>
      </template>
      <template #actions="{ row }">
        <TableAction
          :actions="[
            {
              label: row.publicStatus ? '不公开' : '公开',
              type: 'primary',
              link: true,
              icon: row.publicStatus ? 'lucide:eye-off' : 'lucide:eye',
              auth: ['ai1:music:update'],
              disabled:
                !row.publicStatus && row.status !== AiMusicStatusEnum.SUCCESS,
              onClick: handlePublicStatus.bind(null, row),
            },
          ]"
        />
      </template>
    </Grid>
    <!-- 列表试听：同一时间只播放一首 -->
    <audio
      ref="audioRef"
      class="hidden"
      @ended="playingId = undefined"
      @pause="playingId = undefined"
    ></audio>
  </Page>
</template>
