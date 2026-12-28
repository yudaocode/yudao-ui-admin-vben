<script lang="ts" setup>
import type { PropType } from 'vue';

import {
  computed,
  markRaw,
  nextTick,
  onBeforeUnmount,
  onMounted,
  reactive,
  ref,
  watch,
} from 'vue';

import { useMessage } from '../../../shims/message';
import { loadHostModule } from '../../../shims/modules';

defineOptions({ name: 'FlvVideo' });

const props = defineProps({
  maxPlayers: {
    type: Number,
    default: 9, // 3x3最大数量
  },
  indexs: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
  styleObj: {
    type: Object,
    default: () => ({}),
  },
});
const message = useMessage();

let timer: null | ReturnType<typeof setTimeout> = null;
let isUnmounted = false;
let mpegts: any = null; // mpegts.js 模块，动态导入后赋值
const currentLayout = ref('1x1');
const players = reactive<Record<string, any>>({}); // 对象存储，key为videoId
// 每个播放位的 <video> 元素，key为videoId
const videoElements = new Map<string, HTMLVideoElement>();
const setVideoElement = (videoId: number | string, el: any) => {
  if (el) {
    videoElements.set(String(videoId), el);
  } else {
    videoElements.delete(String(videoId));
  }
};

/** 获取当前布局下的最大播放器数量 */
const getMaxPlayerCount = () => {
  const [rows, cols] = currentLayout.value.split('x').map(Number);
  return rows! * cols!;
};

/** 按 indexs 排序的播放位，不足的补空白占位（纯计算，副作用在 watcher 中） */
const sortedPlayers = computed(() => {
  const maxCount = getMaxPlayerCount();
  const result: any[] = [];

  // 1. 先添加indexs中存在的播放器
  props.indexs.slice(0, maxCount).forEach((videoId) => {
    if (players[videoId]) {
      result.push(players[videoId]);
    } else {
      // 如果不存在则创建新播放器占位
      result.push({
        videoId,
        active: false,
        flvPlayer: null,
        src: '',
      });
    }
  });

  // 2. 如果还有空位，添加空白占位
  while (result.length < maxCount) {
    result.push({
      videoId: `placeholder-${result.length}`,
      active: false,
      flvPlayer: null,
      src: '',
    });
  }

  return result;
});

/** 停止指定播放器 */
const stopPlayer = (videoId: number | string) => {
  const player = players[videoId];
  if (player && player.flvPlayer) {
    const flvPlayer = player.flvPlayer;
    // 先清空引用，避免销毁过程中事件回调再次进入
    player.active = false;
    player.flvPlayer = null;
    player.src = '';
    try {
      flvPlayer.pause();
      flvPlayer.unload();
      flvPlayer.detachMediaElement();
      flvPlayer.destroy();
    } catch (error) {
      console.error('Stop player error:', error);
    }
  }
};

/** 停止所有播放器 */
const stopAll = () => {
  Object.keys(players).forEach((videoId) => {
    stopPlayer(videoId);
  });
};

/** 停止不在 ids 中的播放器 */
const stopPlayersNotIn = (ids: any[] | undefined) => {
  Object.keys(players).forEach((videoId) => {
    if (!(ids || []).includes(Number(videoId))) {
      stopPlayer(videoId);
    }
  });
};

/** 更新布局 */
const updateLayout = () => {
  const count = Math.min(props.indexs.length, getMaxPlayerCount());
  let layout = '1x1';
  if (count > 4) {
    layout = '3x3';
  } else if (count > 1) {
    layout = '2x2';
  }
  currentLayout.value = layout;
};

/** 同步播放器状态 */
const syncPlayers = (newIds: any[], oldIds: any[]) => {
  if (timer) {
    clearTimeout(timer);
  }
  timer = setTimeout(() => {
    const maxCount = getMaxPlayerCount();
    const idsToKeep = new Set(newIds.slice(0, maxCount));

    // 停止不再需要的播放器
    oldIds.forEach((videoId) => {
      if (!idsToKeep.has(videoId)) {
        stopPlayer(videoId);
      }
    });

    // 更新布局
    updateLayout();

    if (timer) clearTimeout(timer);
  }, 0);
};

/** 设置分屏布局，仅支持 1x1、2x2、3x3 */
const setLayout = (layout: string) => {
  return new Promise<void>((resolve) => {
    const validLayouts = ['1x1', '2x2', '3x3'];
    if (!validLayouts.includes(layout)) {
      console.error(
        `Invalid layout: ${layout}. Supported layouts are ${validLayouts.join(', ')}`,
      );
      return;
    }
    currentLayout.value = layout;
    nextTick(resolve);
  });
};

const getFileExtension = (url: string) => {
  // 匹配最后一个点后的字母数字组合（忽略查询参数和哈希）
  const match = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(url.split('/').pop()!);
  return match ? match[1]!.toLowerCase() : '';
};

/** 确保 mpegts.js 已加载 */
const ensureMpegts = async () => {
  if (!mpegts) {
    const mod: any = await loadHostModule('mpegts');
    mpegts = markRaw(mod.default || mod);
  }
  return mpegts;
};

/** 创建FLV播放器 */
const createPlayer = async (src: string, videoId: number | string) => {
  let lib: any;
  try {
    lib = await ensureMpegts();
  } catch (error) {
    console.error('mpegts.js load failed:', error);
    message.error(`Playback error:${error}`);
    return;
  }
  await nextTick();
  if (isUnmounted) return;

  const videoElement = videoElements.get(String(videoId)) || null;
  if (!videoElement) {
    return;
  }

  if (lib.isSupported()) {
    const flvPlayer = markRaw(
      lib.createPlayer({
        type: getFileExtension(src),
        url: src,
        isLive: true,
      }),
    );

    flvPlayer.attachMediaElement(videoElement);
    flvPlayer.load();

    // 初始化播放器状态
    players[videoId] = {
      active: false,
      flvPlayer,
      src,
      videoId,
    };

    // 添加事件监听
    flvPlayer.on(lib.Events.METADATA_ARRIVED, () => {
      if (players[videoId]) {
        players[videoId].active = true;
      }
    });

    flvPlayer.on(lib.Events.ERROR, (err: any) => {
      console.error('FLV player error:', err);
      stopPlayer(videoId);
      message.error(`Playback error:${err}`);
    });

    try {
      const playResult = flvPlayer.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch((error: any) => {
          console.error('Playback error:', error);
          stopPlayer(videoId);
          message.error(`Playback error:${error}`);
        });
      }
    } catch (error) {
      console.error('Playback error:', error);
      stopPlayer(videoId);
      message.error(`Playback error:${error}`);
    }
  }
};

/** 预览指定视频；同地址且已在播放时不重复创建 */
const startPreview = (src: string, videoId: number | string) => {
  if (!src) {
    console.error('No video source provided');
    return;
  }

  // 如果已经存在相同的播放器且src相同，则不处理
  if (
    players[videoId] &&
    players[videoId].src === src &&
    players[videoId].active
  ) {
    return;
  }

  // 停止当前播放器（如果存在）
  if (players[videoId]) {
    stopPlayer(videoId);
  }

  createPlayer(src, videoId);
};

/** 停止所有视频播放 */
const stop = () => {
  stopAll();
};

/** 获取视频项的样式 */
const getItemStyle = (index: number) => {
  const [rows, cols] = currentLayout.value.split('x').map(Number) as [
    number,
    number,
  ];
  const maxIndex = rows * cols - 1;

  if (index > maxIndex) {
    return { display: 'none' };
  }

  return {
    width: `${100 / cols}%`,
    height: `${100 / rows}%`,
  };
};

watch(
  () => props.indexs,
  (newIds, oldIds = []) => {
    // 清理不在 indexs 中的播放器
    stopPlayersNotIn(newIds);
    syncPlayers(newIds, oldIds);
  },
  { immediate: true, deep: true },
);

onMounted(async () => {
  try {
    // 动态加载 mpegts.js（flv.js 的维护版，接口兼容），避免首屏加载；见 shims/modules.ts
    const mod: any = await loadHostModule('mpegts');
    if (isUnmounted) return;
    mpegts = markRaw(mod.default || mod);
    if (!mpegts.isSupported()) {
      console.error('FLV is not supported in this browser');
    }
  } catch (error) {
    console.error('mpegts.js load failed:', error);
  }
});

onBeforeUnmount(() => {
  isUnmounted = true;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  stopAll();
});

/** 供 widgetVideoMonitor 调用 */
defineExpose({ setLayout, startPreview, stop });
</script>

<template>
  <div class="relative h-full w-full flex flex-wrap bg-black" :style="styleObj">
    <div
      v-for="(player, index) in sortedPlayers"
      :key="player.videoId"
      class="relative box-border border border-[#333] border-solid"
      :style="getItemStyle(index)"
    >
      <video
        :ref="(el) => setVideoElement(player.videoId, el)"
        class="h-full w-full object-cover"
        :class="`video-${player.videoId}`"
        controls
        autoplay
        muted
      ></video>
      <div
        v-if="player.src === ''"
        class="absolute left-0 top-0 h-full w-full flex items-center justify-center bg-[#222] text-[14px] text-white"
      >
        <svg
          t="1745889737159"
          class="icon"
          viewBox="0 0 1024 1024"
          version="1.1"
          xmlns="http://www.w3.org/2000/svg"
          p-id="4930"
          width="48"
          height="48"
        >
          <path
            d="M504.832 644.608c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016-38.4-86.016-86.016-86.016z m422.4 250.88h-153.088c118.784-84.48 196.096-222.72 196.096-379.392 0-257.024-208.384-465.408-465.408-465.408S39.424 258.56 39.424 515.584s208.384 465.408 465.408 465.408h422.4c23.552 0 43.008-19.456 43.008-43.008s-19.456-42.496-43.008-42.496z m-422.4 0c-209.408 0-379.392-169.984-379.392-379.392s169.984-379.392 379.392-379.392 379.392 169.984 379.392 379.392c0 209.408-169.984 379.392-379.392 379.392zM289.792 430.08c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016S337.408 430.08 289.792 430.08z m250.88 92.672c0-19.968-15.872-35.84-35.84-35.84s-35.84 15.872-35.84 35.84 15.872 35.84 35.84 35.84 35.84-15.872 35.84-35.84zM712.704 430.08c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016S759.808 430.08 712.704 430.08zM504.832 215.04c-47.616 0-86.016 38.4-86.016 86.016s38.4 86.016 86.016 86.016 86.016-38.4 86.016-86.016S552.448 215.04 504.832 215.04z"
            fill="#ffffff"
            p-id="4931"
          />
        </svg>
      </div>
    </div>
  </div>
</template>
