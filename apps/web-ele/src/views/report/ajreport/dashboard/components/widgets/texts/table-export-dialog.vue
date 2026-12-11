<!--
  大屏表格组件的「导出表格数据」弹窗（预览时右上角「导出」打开）：填文件名、选格式；
  校验文件名、生成文件由运行时 widgetTable.vue 处理（confirm 事件）
-->
<script lang="ts" setup>
import type { PropType } from 'vue';

import type { AjDashboardTableExportSummary } from '@vben/plugins/ajreport/dashboard';

import { IconifyIcon } from '@vben/icons';

import {
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElRadio,
  ElRadioGroup,
} from 'element-plus';

defineOptions({ name: 'AjTableExportDialogView' });

defineProps({
  open: { type: Boolean, default: false },
  fileName: { type: String, default: '' },
  format: { type: String as PropType<'csv' | 'excel'>, default: 'excel' },
  exporting: { type: Boolean, default: false },
  fullscreen: { type: Boolean, default: false },
  width: { type: String, default: '420px' },
  summary: {
    type: Object as PropType<AjDashboardTableExportSummary>,
    required: true,
  },
});
const emit = defineEmits<{
  confirm: [];
  'update:fileName': [value: string];
  'update:format': [value: 'csv' | 'excel'];
  'update:open': [value: boolean];
}>();
</script>

<template>
  <ElDialog
    title="导出表格数据"
    :model-value="open"
    :width="width"
    :fullscreen="fullscreen"
    :close-on-click-modal="false"
    center
    append-to-body
    :z-index="9999"
    class="aj-dashboard-table-export-dialog"
    @update:model-value="(value) => emit('update:open', value)"
  >
    <ElForm label-width="100px" size="small">
      <ElFormItem label="文件名称">
        <ElInput
          :model-value="fileName"
          placeholder="请输入文件名称"
          clearable
          @update:model-value="(value) => emit('update:fileName', value)"
        />
      </ElFormItem>
      <ElFormItem label="导出格式">
        <ElRadioGroup
          :model-value="format"
          @update:model-value="
            (value) => emit('update:format', value as 'csv' | 'excel')
          "
        >
          <ElRadio value="excel">Excel格式(.xlsx)</ElRadio>
          <ElRadio value="csv">CSV格式(.csv)</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem>
        <div class="mt-[5px] rounded-[4px] bg-[#f5f7fa] px-[15px] py-[10px]">
          <p class="mx-0 my-[5px] flex items-center text-[13px] text-[#606266]">
            <IconifyIcon
              icon="ep:info-filled"
              class="mr-[5px] text-[#409eff]"
            />
            表格名称：数据表
          </p>
          <!-- 动态数据分页时只有当前页在前端，导出当前页并写明范围；其余情况导出全部行 -->
          <p
            v-if="summary.currentPageOnly"
            class="mx-0 my-[5px] flex items-center text-[13px] text-[#606266]"
          >
            <IconifyIcon icon="ep:tickets" class="mr-[5px] text-[#409eff]" />
            导出范围：当前第 {{ summary.pageNo }} 页 {{ summary.rows }}行
            {{ summary.columns }}列（共 {{ summary.total }} 行）
          </p>
          <p
            v-else
            class="mx-0 my-[5px] flex items-center text-[13px] text-[#606266]"
          >
            <IconifyIcon icon="ep:tickets" class="mr-[5px] text-[#409eff]" />
            数据总量：{{ summary.rows }}行 {{ summary.columns }}列
          </p>
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <span class="dialog-footer">
        <ElButton size="small" @click="emit('update:open', false)">
          取 消
        </ElButton>
        <ElButton
          size="small"
          type="primary"
          :loading="exporting"
          @click="emit('confirm')"
        >
          确定导出
        </ElButton>
      </span>
    </template>
  </ElDialog>
</template>

<style lang="scss">
/*
 * 导出对话框：append-to-body 后对话框不在本组件 DOM 下，scoped 的 :deep 匹配不到，这里不用 scoped，
 * 全部限定在对话框自身的专属类 .aj-dashboard-table-export-dialog 下，只作用于本组件的导出对话框
 * 窄屏（≤ 576px）由 fullscreen 属性切到全屏，下面按 Element Plus 的 .is-fullscreen 调整内部布局，宽高仍由 Element Plus 控制
 */
.el-dialog.aj-dashboard-table-export-dialog {
  padding: 0;
  border-radius: 6px;
  box-shadow: 0 3px 10px rgb(0 0 0 / 30%);

  @media screen and (width <= 768px) {
    .el-form-item__label {
      width: 80px !important;
    }

    .el-radio-group {
      flex-wrap: wrap;
    }
  }

  .el-dialog__header {
    padding: 15px 20px;
    border-bottom: 1px solid var(--el-border-color-lighter);
  }

  .el-dialog__body {
    padding: 20px;
  }

  .el-dialog__footer {
    padding: 10px 20px 15px;
    border-top: 1px solid var(--el-border-color-lighter);
  }

  .el-form-item {
    margin-bottom: 15px;
  }

  &.is-fullscreen {
    display: flex;
    flex-direction: column;
    border-radius: 0;

    .el-dialog__body {
      flex: 1;
      min-height: 0;
      padding: 15px;
      overflow-y: auto;
    }

    .el-radio-group {
      display: flex;
      flex-direction: column;
      align-items: flex-start;

      .el-radio {
        margin-right: 0;
        margin-bottom: 10px;
      }
    }
  }
}
</style>
