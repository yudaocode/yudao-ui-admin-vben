<script lang="ts" setup>
import type { Api } from '@form-create/element-ui';

import type { VxeTableGridOptions } from '#/adapter/vxe-table';
import type { BpmTaskRespVO } from '#/api/bpm/task';

import { nextTick, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { DICT_TYPE } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import FormCreate from '@form-create/element-ui';
import { ElButton } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { getTaskListByProcessInstanceId } from '#/api/bpm/task';
import { setPreviewConfAndFields } from '#/components/form-create';
import { useFormCreate } from '#/plugins/form-create';
import { TaskEvidence } from '#/views/bpm/task/components';

/** 任务表单数据 */
interface TaskForm {
  rule: any[];
  option: Record<string, any>;
  value: Record<string, any>;
}

defineOptions({ name: 'BpmProcessInstanceTaskList' });

const props = defineProps<{
  id: string;
  loading: boolean;
}>();

useFormCreate(); // 按需安装 form-create，需在渲染表单之前

/** 流转记录的字段 */
function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'name',
      title: '审批节点',
      minWidth: 150,
    },
    {
      field: 'approver',
      title: '审批人',
      slots: {
        default: ({ row }: { row: BpmTaskRespVO }) =>
          row.assigneeUser?.nickname || row.ownerUser?.nickname || '',
      },
      minWidth: 180,
    },
    {
      field: 'createTime',
      title: '开始时间',
      formatter: 'formatDateTime',
      minWidth: 180,
    },
    {
      field: 'endTime',
      title: '结束时间',
      formatter: 'formatDateTime',
      minWidth: 180,
    },
    {
      field: 'status',
      title: '审批状态',
      minWidth: 150,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.BPM_TASK_STATUS },
      },
    },
    {
      field: 'reason',
      title: '审批建议',
      slots: {
        default: 'slot-reason',
      },
      minWidth: 200,
    },
    {
      field: 'evidence',
      title: '附件/签名',
      slots: {
        default: 'slot-evidence',
      },
      minWidth: 220,
    },
    {
      field: 'durationInMillis',
      title: '耗时',
      minWidth: 180,
      formatter: 'formatDuration',
    },
  ];
}

const formRef = ref<{ fapi: Api }>(); // 表单预览：FormCreate 组件实例上的表单 API
const taskForm = ref<TaskForm>({
  rule: [],
  option: {},
  value: {},
});

const [Modal, modalApi] = useVbenModal({
  title: '查看表单',
  footer: false,
});

/** 刷新列表 */
function handleRefresh() {
  return gridApi.query();
}

/** 查看任务的表单详情 */
async function handleShowFormDetail(row: BpmTaskRespVO, formConf: string) {
  // 设置表单配置和表单字段
  taskForm.value = {
    rule: [],
    option: {},
    value: row,
  };
  setPreviewConfAndFields(
    taskForm,
    formConf,
    row.formFields || [],
    row.formVariables || {},
  );

  // 打开弹窗
  modalApi.open();
  // 等待表单渲染
  await nextTick();
  // 获取表单 API 实例
  const formApi = formRef.value?.fapi;
  if (!formApi) {
    return;
  }
  // 设置表单不可编辑
  formApi.btn.show(false);
  formApi.resetBtn.show(false);
  formApi.disabled(true);
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    keepSource: true,
    showFooter: true,
    border: true,
    proxyConfig: {
      ajax: {
        query: async () => await getTaskListByProcessInstanceId(props.id),
      },
    },
    rowConfig: {
      keyField: 'id',
      isHover: true,
    },
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      enabled: false,
    },
  } as VxeTableGridOptions<BpmTaskRespVO>,
});

defineExpose({
  refresh: handleRefresh,
});
</script>

<template>
  <div class="h-full">
    <Grid>
      <template #slot-reason="{ row }">
        <div class="flex flex-wrap items-center justify-center">
          <span v-if="row.reason">{{ row.reason }}</span>
          <ElButton
            v-if="row.formId && row.formId > 0 && row.formConf"
            type="primary"
            size="small"
            plain
            class="ml-1"
            @click="handleShowFormDetail(row, row.formConf)"
          >
            <IconifyIcon icon="lucide:file-text" />
            <span class="!ml-0.5 text-xs">查看表单</span>
          </ElButton>
        </div>
      </template>
      <template #slot-evidence="{ row }">
        <TaskEvidence
          compact
          :attachments="row.attachments"
          :sign-pic-url="row.signPicUrl"
        />
      </template>
    </Grid>
  </div>
  <Modal class="w-3/5">
    <!-- TODO @jason：是不是 antd 和 ele 保持统一？ -->
    <FormCreate
      ref="formRef"
      v-model="taskForm.value"
      :option="taskForm.option"
      :rule="taskForm.rule"
    />
  </Modal>
</template>
