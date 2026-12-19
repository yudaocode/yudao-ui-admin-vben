<!-- emoji 表情选择组件 -->
<script lang="ts" setup>
import type { Emoji } from './emoji';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Popover } from 'antdv-next';

import { useEmoji } from './emoji';

const emits = defineEmits<{
  selectEmoji: [emoji: Emoji];
}>(); // 选择 emoji 表情
const { getEmojiList } = useEmoji();
const emojiList = computed(() => getEmojiList());

/** 选择表情 */
function handleSelect(item: Emoji) {
  // 整个 emoji 数据传递出去，方便以后输入框直接显示表情
  emits('selectEmoji', item);
}
</script>

<template>
  <Popover placement="top" :trigger="['click']">
    <template #content>
      <!-- TODO: antdv-next 暂不支持 List 组件，后续组件库会新增 Listy 组件替代 List -->
      <div class="h-[300px] w-[500px] overflow-auto">
        <ul class="ml-2 flex flex-wrap px-2">
          <li
            v-for="(item, index) in emojiList"
            :key="index"
            :title="item.name"
            class="w-1/10 m-2 flex cursor-pointer items-center justify-center border border-solid border-primary p-2"
            @click="handleSelect(item)"
          >
            <img :src="item.url" class="size-4" />
          </li>
        </ul>
      </div>
    </template>
    <IconifyIcon
      class="ml-2.5 size-6 cursor-pointer"
      icon="twemoji:grinning-face"
    />
  </Popover>
</template>
