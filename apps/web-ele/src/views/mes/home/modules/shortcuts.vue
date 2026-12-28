<script lang="ts" setup>
import { computed } from 'vue';

import { useAccess } from '@vben/access';
import { IconifyIcon } from '@vben/icons';

import { ElCard, ElCol, ElRow } from 'element-plus';

defineOptions({ name: 'MesHomeShortcuts' });

const emit = defineEmits<{
  navigate: [name: string];
}>();

const { hasAccessByCodes } = useAccess();

const shortcuts = [
  {
    bgColor: '#409EFF',
    icon: 'lucide:file-text',
    name: '生产工单',
    permission: 'mes:pro-work-order:query',
    routeName: 'MesProWorkOrder',
  },
  {
    bgColor: '#67C23A',
    icon: 'lucide:edit',
    name: '生产报工',
    permission: 'mes:pro-feedback:query',
    routeName: 'MesProFeedback',
  },
  {
    bgColor: '#E6A23C',
    icon: 'lucide:search',
    name: '质量检验',
    permission: 'mes:qc-iqc:query',
    routeName: 'MesQcIqc',
  },
  {
    bgColor: '#F56C6C',
    icon: 'lucide:box',
    name: '库存查询',
    permission: 'mes:wm-material-stock:query',
    routeName: 'MesWmMaterialStock',
  },
  {
    bgColor: '#7c3aed',
    icon: 'lucide:cpu',
    name: '设备管理',
    permission: 'mes:dv-machinery:query',
    routeName: 'MesDvMachinery',
  },
  {
    bgColor: '#0ea5e9',
    icon: 'lucide:list',
    name: '生产任务',
    permission: 'mes:pro-task:query',
    routeName: 'MesProTask',
  },
  {
    bgColor: '#14b8a6',
    icon: 'lucide:truck',
    name: '到货通知',
    permission: 'mes:wm-arrival-notice:query',
    routeName: 'MesWmArrivalNotice',
  },
  {
    bgColor: '#f59e0b',
    icon: 'lucide:settings-2',
    name: '设备维修',
    permission: 'mes:dv-repair:query',
    routeName: 'MesDvRepair',
  },
  {
    bgColor: '#ec4899',
    icon: 'lucide:tickets',
    name: '流转卡',
    permission: 'mes:pro-card:query',
    routeName: 'MesProCard',
  },
]; // 快捷入口列表，3×3 网格布局与工单状态分布面板等高
const accessibleShortcuts = computed(() =>
  shortcuts.filter((item) => hasAccessByCodes([item.permission])),
); // 按目标页面的查询权限过滤
</script>

<template>
  <ElCard header="快捷入口" class="h-full">
    <ElRow :gutter="16">
      <ElCol
        v-for="item in accessibleShortcuts"
        :key="item.name"
        :span="8"
        class="mb-4"
      >
        <div
          class="hover:bg-accent flex cursor-pointer flex-col items-center gap-2 rounded-lg py-3 transition-all hover:-translate-y-0.5"
          @click="emit('navigate', item.routeName)"
        >
          <div
            class="flex size-12 items-center justify-center rounded-xl text-white"
            :style="{ background: item.bgColor }"
          >
            <IconifyIcon class="size-6" :icon="item.icon" />
          </div>
          <span class="text-sm">{{ item.name }}</span>
        </div>
      </ElCol>
    </ElRow>
  </ElCard>
</template>
