<!--
  大屏设计器的顶部按钮区：保存、预览、撤销、恢复、操作历史、吸附对齐开关、快捷键帮助、缩放、导入、导出。
  按钮区的静态布局写在根元素的 UnoCSS 类上；按钮的悬停、禁用状态、箭头旋转和导出下拉菜单由运行时共用的设计器样式
  （@vben/plugins 的 components/styles/designer.scss）的 .top-button .btn、.nav 规则提供，这些类名和 DOM 结构要与之对应。
  预览下拉的适配方式选项来自 AJ_DASHBOARD_FIT_OPTIONS（与大屏设置「适配方式」一致）。
  按钮只往外发事件，由运行时的 designer/index.vue 处理；导入用 Upload 的 customRequest 把选中的文件交给 importRequest
  （usePersist 的 handleUpload），导入结束后它通过暴露的 clearImportFiles 清空已选文件。
  根节点用 ConfigProvider 套设计器深色主题，让提示、操作历史气泡也是深色。
-->
<script lang="ts" setup>
import type { UploadProps } from 'ant-design-vue';

import type { PropType } from 'vue';

import type { HistoryItem } from '@vben/plugins/ajreport/dashboard/designer-shared';

import { ref } from 'vue';

import {
  AJ_DASHBOARD_EXPORT_TYPE,
  AJ_DASHBOARD_FIT_OPTIONS,
  checkPermi,
  Icon,
  vHasPermi,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import { ConfigProvider, Popover, Tooltip, Upload } from 'ant-design-vue';

import { dashboardDesignerTheme } from '../theme';
import HistoryPanel from './history-panel.vue';

defineOptions({ name: 'AjDesignerToolbar' });

const props = defineProps({
  // 当前缩放档位在 sizeRange 里的下标；0 是最小档、8 是最大档
  currentSizeRangeIndex: {
    type: Number,
    required: true,
  },
  // 「默认比例」对应的档位下标（index.vue 的 defaultSize.index）
  defaultSizeIndex: {
    type: Number,
    required: true,
  },
  // 当前缩放百分比，可能是小数或字符串
  scaleNum: {
    type: [Number, String],
    required: true,
  },
  // 导入 ZIP：选中文件后调用
  importRequest: {
    type: Function as PropType<(file: File) => Promise<unknown>>,
    required: true,
  },
  // 吸附对齐是否开启
  snapEnabled: {
    type: Boolean,
    default: false,
  },
  // 操作历史列表（utils/revoke.ts 的 list），打开面板时由设计器刷新
  historyItems: {
    type: Array as PropType<HistoryItem[]>,
    default: () => [],
  },
});
defineEmits([
  'save',
  'preview',
  'undo',
  'redo',
  'toggleSnap',
  'setSize',
  'export',
  'historyOpen',
  'historyJump',
  'shortcutHelp',
]);

const importFiles = ref<UploadProps['fileList']>([]); // 已选文件（max-count 为 1，不清空就选不了下一个）
const { STATIC, DYNAMIC, WITH_DATA_SET } = AJ_DASHBOARD_EXPORT_TYPE; // 导出方式，即接口参数 showDataSet
const canExportWithDataSet = checkPermi(['report:aj:data-set:query']); // 完整包需要数据集查询权限

/** Upload 的 customRequest：把选中的 ZIP 交给设计器导入，并回报上传结果 */
const handleImportRequest: NonNullable<UploadProps['customRequest']> = async (
  options,
) => {
  try {
    await props.importRequest(options.file as File);
    options.onSuccess?.({});
  } catch (error) {
    options.onError?.(error as Error);
  }
};

/** 导入结束后清空已选文件 */
const clearImportFiles = () => {
  importFiles.value = [];
};

/** Tooltip 没有 disabled：禁用时强制关闭，否则交给组件自己控制 */
const tipOpen = (disabled: boolean) => (disabled ? false : undefined);

defineExpose({ clearImportFiles });
</script>

<template>
  <ConfigProvider :theme="dashboardDesignerTheme">
    <div class="top-button ml-[9px] h-[40px] flex flex-row leading-[40px]">
      <span class="btn" @click="$emit('save')">
        <Tooltip title="保存" placement="bottom">
          <i class="iconfont iconsave"></i>
        </Tooltip>
      </span>
      <!-- 预览：点图标按已保存的大屏设置「适配方式」预览；下拉可临时换一种适配方式（查看页带 ajDashboardFit，不保存） -->
      <span class="btn">
        <ul class="nav">
          <li>
            <Tooltip title="预览（按大屏设置的适配方式）" placement="bottom">
              <i class="iconfont iconyulan" @click="$emit('preview')"></i>
            </Tooltip>
            <Icon class="btn-arrow-icon" icon="ep:arrow-down" :size="10" />
            <ul>
              <li>
                <Tooltip
                  title="按已保存的大屏设置「适配方式」"
                  placement="right"
                >
                  <div @click="$emit('preview')">按设置预览</div>
                </Tooltip>
              </li>
              <li v-for="option in AJ_DASHBOARD_FIT_OPTIONS" :key="option.code">
                <Tooltip
                  :title="`${option.tip}（只本次预览，不保存）`"
                  placement="right"
                >
                  <div @click="$emit('preview', option.code)">
                    {{ option.name }}预览
                  </div>
                </Tooltip>
              </li>
            </ul>
          </li>
        </ul>
      </span>

      <span class="btn" @click="$emit('undo')">
        <Tooltip title="撤销" placement="bottom">
          <i class="iconfont iconundo"></i>
        </Tooltip>
      </span>

      <span class="btn" @click="$emit('redo')">
        <Tooltip title="恢复" placement="bottom">
          <i class="iconfont iconhuifubeifen"></i>
        </Tooltip>
      </span>

      <!-- 操作历史：点开时由设计器刷新列表（history-open），点某一步跳过去（history-jump） -->
      <Popover
        trigger="click"
        placement="bottomLeft"
        :overlay-style="{ width: '300px' }"
        @open-change="(open: boolean) => open && $emit('historyOpen')"
      >
        <template #content>
          <HistoryPanel
            :items="historyItems"
            @jump="(index) => $emit('historyJump', index)"
          />
        </template>
        <button type="button" class="btn bg-transparent" aria-label="操作历史">
          <Tooltip title="操作历史" placement="bottom">
            <Icon icon="ep:clock" :size="16" />
          </Tooltip>
        </button>
      </Popover>

      <!-- 吸附对齐：默认关闭，开启后图标高亮；原生按钮，可键盘操作，aria-pressed 表示开关状态 -->
      <button
        type="button"
        class="btn bg-transparent"
        :class="{ '!text-[#409eff]': snapEnabled }"
        aria-label="吸附对齐"
        :aria-pressed="snapEnabled"
        @click="$emit('toggleSnap')"
      >
        <Tooltip
          :title="
            snapEnabled
              ? '吸附对齐（已开启）：拖动单个组件靠近画布或其他组件的边缘、中心时自动对齐，点击关闭'
              : '吸附对齐（已关闭）：点击开启'
          "
          placement="bottom"
        >
          <Icon icon="ep:magnet" :size="16" />
        </Tooltip>
      </button>

      <button
        type="button"
        class="btn bg-transparent"
        aria-label="快捷键"
        @click="$emit('shortcutHelp')"
      >
        <Tooltip title="快捷键（?）" placement="bottom">
          <Icon icon="ep:help" :size="16" />
        </Tooltip>
      </button>

      <span
        class="btn"
        :class="{
          'btn-disable': currentSizeRangeIndex === 0,
        }"
        @click="$emit('setSize', 0)"
      >
        <Tooltip
          :open="tipOpen(currentSizeRangeIndex === 0)"
          title="缩小"
          placement="bottom"
        >
          <Icon icon="ep:minus" :size="16" />
        </Tooltip>
      </span>
      <span
        class="btn scale-num"
        :class="{
          'btn-disable': currentSizeRangeIndex === defaultSizeIndex,
        }"
        @click="$emit('setSize', 2)"
      >
        <Tooltip
          :open="tipOpen(currentSizeRangeIndex === defaultSizeIndex)"
          title="默认比例"
          placement="bottom"
        >
          <span> {{ parseInt(String(scaleNum)) }}% </span>
        </Tooltip>
      </span>
      <span
        class="btn"
        :class="{
          'btn-disable': currentSizeRangeIndex === 8,
        }"
        @click="$emit('setSize', 1)"
      >
        <Tooltip
          :open="tipOpen(currentSizeRangeIndex === 8)"
          title="放大"
          placement="bottom"
        >
          <Icon icon="ep:plus" :size="16" />
        </Tooltip>
      </span>

      <span class="btn" v-hasPermi="['report:aj:dashboard:import']">
        <Tooltip title="导入" placement="bottom">
          <Upload
            v-model:file-list="importFiles"
            accept=".zip"
            :custom-request="handleImportRequest"
            :show-upload-list="false"
            :max-count="1"
          >
            <i class="iconfont icondaoru"></i>
          </Upload>
        </Tooltip>
      </span>
      <span class="btn" v-hasPermi="['report:aj:dashboard:export']">
        <ul class="nav">
          <li>
            <i class="iconfont icondaochu"></i>
            <Icon class="btn-arrow-icon" icon="ep:arrow-down" :size="10" />
            <ul>
              <li>
                <Tooltip title="适合当前系统" placement="right">
                  <div @click="$emit('export', DYNAMIC)">导出(包含数据集)</div>
                </Tooltip>
              </li>
              <li>
                <Tooltip title="适合跨系统" placement="right">
                  <div @click="$emit('export', STATIC)">导出(不包含数据集)</div>
                </Tooltip>
              </li>
              <li>
                <Tooltip
                  :title="
                    canExportWithDataSet
                      ? '附带数据集定义（SQL、脚本），适合换环境导入'
                      : '需要数据集查询权限，当前账号没有'
                  "
                  placement="right"
                >
                  <div @click="$emit('export', WITH_DATA_SET)">
                    导出(完整包)
                  </div>
                </Tooltip>
              </li>
            </ul>
          </li>
        </ul>
      </span>
    </div>
  </ConfigProvider>
</template>
