<!--
  大屏表格组件的「导出表格数据」弹窗（预览时右上角「导出」打开）：填文件名、选格式；
  校验文件名、生成文件由运行时 widgetTable.vue 处理（confirm 事件）
-->
<script lang="ts" setup>
import type { PropType } from 'vue';

import type { AjDashboardTableExportSummary } from '@vben/plugins/ajreport/dashboard';

import { computed } from 'vue';

import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Form,
  FormItem,
  Input,
  Modal,
  Radio,
  RadioGroup,
} from 'antdv-next';

defineOptions({ name: 'AjTableExportDialogView' });

const props = defineProps({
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

/** 窄屏（≤ 576px）由 fullscreen 切到全屏：antd 的弹窗没有全屏属性，按专属类铺满视口 */
const wrapClassName = computed(() =>
  props.fullscreen
    ? 'aj-dashboard-table-export-dialog is-fullscreen'
    : 'aj-dashboard-table-export-dialog',
);
</script>

<template>
  <Modal
    title="导出表格数据"
    :open="open"
    :width="fullscreen ? '100%' : width"
    :mask-closable="false"
    :z-index="9999"
    :wrap-class-name="wrapClassName"
    @update:open="(value: boolean) => emit('update:open', value)"
  >
    <Form :label-col="{ style: { width: '100px' } }" size="small">
      <FormItem label="文件名称">
        <Input
          :value="fileName"
          placeholder="请输入文件名称"
          allow-clear
          @update:value="(value) => emit('update:fileName', value ?? '')"
        />
      </FormItem>
      <FormItem label="导出格式">
        <RadioGroup
          :value="format"
          @update:value="
            (value: any) => emit('update:format', value as 'csv' | 'excel')
          "
        >
          <Radio value="excel">Excel格式(.xlsx)</Radio>
          <Radio value="csv">CSV格式(.csv)</Radio>
        </RadioGroup>
      </FormItem>
      <FormItem>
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
      </FormItem>
    </Form>
    <template #footer>
      <Button size="small" @click="emit('update:open', false)"> 取 消 </Button>
      <Button
        size="small"
        type="primary"
        :loading="exporting"
        @click="emit('confirm')"
      >
        确定导出
      </Button>
    </template>
  </Modal>
</template>

<style lang="scss">
/*
 * 导出对话框：弹窗挂在 body 下，scoped 的 :deep 匹配不到，这里不用 scoped，
 * 全部限定在对话框外层的专属类 .aj-dashboard-table-export-dialog 下，只作用于本组件的导出对话框。
 * 标题、底部按钮居中（同源 center）；窄屏全屏时铺满视口、内容区可滚动，单选项改为竖排
 */
.aj-dashboard-table-export-dialog {
  @media screen and (width <= 768px) {
    .ant-form-item-label {
      width: 80px !important;
    }

    .ant-radio-group {
      display: flex;
      flex-wrap: wrap;
    }
  }

  .ant-modal-title,
  .ant-modal-footer {
    text-align: center;
  }

  .ant-form-item {
    margin-bottom: 15px;
  }

  &.is-fullscreen {
    overflow: hidden;

    .ant-modal {
      top: 0;
      max-width: 100vw;
      padding-bottom: 0;
      margin: 0;
    }

    .ant-modal-content {
      display: flex;
      flex-direction: column;
      height: 100vh;
      border-radius: 0;
    }

    .ant-modal-body {
      flex: 1;
      min-height: 0;
      overflow-y: auto;
    }

    .ant-radio-group {
      display: flex;
      flex-direction: column;
      align-items: flex-start;

      .ant-radio-wrapper {
        margin-right: 0;
        margin-bottom: 10px;
      }
    }
  }
}
</style>
