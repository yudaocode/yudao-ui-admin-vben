<!--
  图表点击动作「弹窗」：在本页弹窗里用 iframe 打开地址；地址由运行时 useWidget 的 clickDialogUrl 给出，已限定为 http、https。
  同源 @/components/Dialog 的用法：标题「详情」、宽 70%、垂直居中、点遮罩不关闭、关闭后销毁内容、标题栏可切换全屏
-->
<script lang="ts" setup>
import { ref, watch } from 'vue';

import { Icon } from '@vben/plugins/ajreport/dashboard/designer-shared';

import { Modal } from 'ant-design-vue';

defineOptions({ name: 'AjClickActionDialogView' });

const props = withDefaults(
  defineProps<{
    url?: string;
  }>(),
  {
    url: '',
  },
);
const emit = defineEmits<{ 'update:url': [value: string] }>();

const isFullscreen = ref(false);
/** 每次打开都从非全屏开始（同源 defaultFullscreen） */
watch(
  () => props.url,
  (url) => {
    if (url) {
      isFullscreen.value = false;
    }
  },
);
</script>

<template>
  <Modal
    :open="!!url"
    :width="isFullscreen ? '100%' : '70%'"
    centered
    destroy-on-close
    :footer="null"
    :mask-closable="false"
    :wrap-class-name="
      isFullscreen
        ? 'aj-click-action-dialog is-fullscreen'
        : 'aj-click-action-dialog'
    "
    @cancel="emit('update:url', '')"
  >
    <template #title>
      <div class="flex items-center justify-between pr-[30px]">
        <span>详情</span>
        <button
          :aria-label="isFullscreen ? '退出全屏' : '全屏'"
          :aria-pressed="isFullscreen"
          class="aj-click-action-dialog__action"
          type="button"
          @click="isFullscreen = !isFullscreen"
        >
          <Icon
            class="cursor-pointer"
            :icon="
              isFullscreen
                ? 'radix-icons:exit-full-screen'
                : 'radix-icons:enter-full-screen'
            "
            hover-color="hsl(var(--primary))"
          />
        </button>
      </div>
    </template>
    <iframe
      :src="url"
      class="w-full border-none"
      :class="isFullscreen ? 'h-[calc(100vh-110px)]' : 'h-[60vh]'"
    ></iframe>
  </Modal>
</template>

<style lang="scss">
// :where 不增加优先级，只重置原生 button 默认样式，保留 focus outline
:where(.aj-click-action-dialog__action) {
  display: inline-flex;
  align-items: center;
  padding: 0;
  font: inherit;
  color: inherit;
  cursor: pointer;
  background: transparent;
  border: 0;
}

.aj-click-action-dialog.is-fullscreen {
  overflow: hidden;

  .ant-modal {
    top: 0;
    max-width: 100vw;
    padding-bottom: 0;
    margin: 0;
  }

  .ant-modal-content {
    height: 100vh;
    border-radius: 0;
  }
}
</style>
