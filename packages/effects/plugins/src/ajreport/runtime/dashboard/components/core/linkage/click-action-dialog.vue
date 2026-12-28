<!-- 图表点击动作「弹窗」：在本页弹窗里用 iframe 打开地址；地址由 useWidget 的 clickDialogUrl 给出，已限定为 http、https。
     弹窗按宿主的组件库显示（host.ui.ClickActionDialog，见 host/ui.ts） -->
<script lang="ts" setup>
import { useAjDashboardHost } from '../../../host/context';

defineOptions({ name: 'ClickActionDialog' });

defineProps({
  url: { type: String, default: '' },
});
const emit = defineEmits(['update:url']);

const host = useAjDashboardHost();
</script>

<template>
  <component
    :is="host.ui.ClickActionDialog"
    :url="url"
    @update:url="(value: string) => emit('update:url', value)"
  />
</template>
