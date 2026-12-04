<script lang="ts" setup>
import { ref, watch } from 'vue';

import { IconifyIcon } from '@vben/icons';

import { Checkbox } from 'ant-design-vue';

/**
 * AJ 报表的列表卡片：大屏、数据报表、打印模板三个列表共用同一种卡片结构。
 * 只管外观：封面（图片或图标）、名称、编码、勾选框；标签、补充信息、操作按钮由父页面用插槽放进来，
 * 权限、跳转、弹窗都在父页面
 */
defineOptions({ name: 'ReportAjReportCard' });

const props = withDefaults(
  defineProps<{
    checkable?: boolean; // 是否显示勾选框（批量操作用）
    checked?: boolean; // 是否已勾选
    code?: string; // 编码
    coverUrl?: string; // 封面图地址
    icon: string; // 没有封面图、封面图加载失败时显示的图标
    title: string; // 名称
  }>(),
  {
    checkable: false,
    checked: false,
    code: undefined,
    coverUrl: undefined,
  },
);

const emit = defineEmits<{ 'update:checked': [value: boolean] }>();

/** 封面图加载失败：换回图标；地址变了重新尝试 */
const coverFailed = ref(false);
watch(
  () => props.coverUrl,
  () => (coverFailed.value = false),
);
</script>

<template>
  <div
    class="bg-card flex flex-col overflow-hidden rounded-md border transition-shadow duration-200 hover:shadow-md"
    :class="checked ? 'border-primary' : 'border-border'"
  >
    <!-- 封面：有封面图时显示图片，没有或加载失败时显示图标 -->
    <div
      class="bg-muted text-muted-foreground relative flex h-[140px] items-center justify-center"
    >
      <img
        v-if="coverUrl && !coverFailed"
        class="size-full object-cover"
        :src="coverUrl"
        :alt="title"
        loading="lazy"
        @error="coverFailed = true"
      />
      <IconifyIcon v-else :icon="icon" class="size-12" />
      <Checkbox
        v-if="checkable"
        class="!absolute left-2.5 top-1"
        :checked="checked"
        :aria-label="`选择 ${title}`"
        @update:checked="(value: boolean) => emit('update:checked', !!value)"
      />
    </div>
    <!-- 信息 -->
    <div class="min-w-0 flex-1 px-3.5 py-2.5">
      <div class="flex items-center gap-2">
        <div
          class="text-foreground min-w-0 flex-1 truncate text-[15px]"
          :title="title"
        >
          {{ title }}
        </div>
        <slot name="tags"></slot>
      </div>
      <div
        v-if="code"
        class="text-muted-foreground mt-1 truncate text-xs"
        :title="code"
      >
        {{ code }}
      </div>
      <div class="text-muted-foreground mt-1 text-xs leading-[18px]">
        <slot></slot>
      </div>
    </div>
    <!-- 操作：由父页面按权限放按钮 -->
    <div
      class="border-border flex items-center justify-center border-t px-2 py-1"
    >
      <slot name="actions"></slot>
    </div>
  </div>
</template>
