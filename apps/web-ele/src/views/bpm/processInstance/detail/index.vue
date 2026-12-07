<script lang="ts" setup>
import type { BpmProcessInstanceApi } from '#/api/bpm/processInstance';
import type { UserSimpleRespVO } from '#/api/system/user';

import { nextTick, onMounted, ref, shallowRef, watch } from 'vue';

import { useAccess } from '@vben/access';
import { Page, useVbenModal } from '@vben/common-ui';
import {
  BpmFieldPermissionType,
  BpmModelFormType,
  BpmModelType,
  BpmTaskStatusEnum,
  DICT_TYPE,
} from '@vben/constants';
import { useTabs } from '@vben/hooks';
import {
  IconifyIcon,
  SvgBpmApproveIcon,
  SvgBpmCancelIcon,
  SvgBpmRejectIcon,
  SvgBpmRunningIcon,
} from '@vben/icons';
import { formatDateTime } from '@vben/utils';

import {
  ElAvatar,
  ElButton,
  ElCard,
  ElCol,
  ElMessage,
  ElRow,
  ElTabPane,
  ElTabs,
} from 'element-plus';

import {
  getApprovalDetail as getApprovalDetailApi,
  getProcessInstanceBpmnModelView,
} from '#/api/bpm/processInstance';
import { resubmitTask } from '#/api/bpm/task';
import { getSimpleUserList } from '#/api/system/user';
import DictTag from '#/components/dict-tag/dict-tag.vue';
import { setConfAndFields2 } from '#/components/form-create';
import { useFormCreate } from '#/plugins/form-create';
import { router } from '#/router';
import { registerComponent } from '#/utils';
import {
  applySubFormsPermission,
  hasSubForm,
  isSubFieldPermissionField,
} from '#/views/bpm/components/simple-process-design/helpers';

import ProcessInstanceBpmnViewer from './modules/bpm-viewer.vue';
import BpmProcessInstanceCommentList from './modules/comment-list.vue';
import ProcessInstanceOperationButton from './modules/operation-button.vue';
import ProcessPrint from './modules/process-print.vue';
import ProcessInstanceSimpleViewer from './modules/simple-bpm-viewer.vue';
import BpmProcessInstanceTaskList from './modules/task-list.vue';
import ProcessInstanceTimeline from './modules/time-line.vue';

defineOptions({ name: 'BpmProcessInstanceDetail' });

const props = defineProps<{
  activityId?: string; // 流程活动编号，用于抄送查看
  id: string; // 流程实例的编号
  taskId?: string; // 任务编号
}>();

useFormCreate(); // 按需安装 form-create，需在渲染表单之前

const { hasAccessByCodes } = useAccess();
const { closeCurrentTab } = useTabs();

const revisionTaskId = ref<string>(); // 退回修改中的任务编号：当前用户是修改人时，由后端返回
const revisionId = ref<string>(); // 退回修改的批次编号：重新提交时传递，避免过期的页面提交
const resubmitLoading = ref(false); // 重新提交的加载中

const processInstanceLoading = ref(false); // 流程实例的加载中
const processInstance = ref<BpmProcessInstanceApi.ProcessInstance>(); // 流程实例
const processDefinition = ref<any>({}); // 流程定义
const processModelView = ref<any>({}); // 流程模型视图
const operationButtonRef = ref(); // 操作按钮组件 ref
const activeTab = ref('form');
const commentListRef = ref(); // 评论列表组件 ref
const taskListRef = ref();
const auditIconsMap: {
  [key: string]:
    | typeof SvgBpmApproveIcon
    | typeof SvgBpmCancelIcon
    | typeof SvgBpmRejectIcon
    | typeof SvgBpmRunningIcon;
} = {
  [BpmTaskStatusEnum.RUNNING]: SvgBpmRunningIcon,
  [BpmTaskStatusEnum.APPROVE]: SvgBpmApproveIcon,
  [BpmTaskStatusEnum.REJECT]: SvgBpmRejectIcon,
  [BpmTaskStatusEnum.CANCEL]: SvgBpmCancelIcon,
  [BpmTaskStatusEnum.APPROVING]: SvgBpmApproveIcon,
  [BpmTaskStatusEnum.RETURN]: SvgBpmRejectIcon,
  [BpmTaskStatusEnum.WAIT]: SvgBpmRunningIcon,
};
const activityNodes = ref<BpmProcessInstanceApi.ApprovalNodeInfo[]>([]); // 审批节点信息
const userOptions = ref<UserSimpleRespVO[]>([]); // 用户列表

const fApi = ref<any>();
const detailForm = ref({
  rule: [],
  option: {},
  value: {},
}); // 流程实例的表单详情
const writableFields: Array<string> = []; // 表单可以编辑的字段
const fieldsPermission = ref<Record<string, string>>(); // 表单字段权限，打印时沿用

const BusinessFormComponent = shallowRef<any>(null); // 异步组件(业务表单）

/** 获取详情 */
async function getDetail() {
  // 获得审批详情
  await getApprovalDetail();
  // 获得流程模型视图
  await getProcessModelView();
}

/** 获得审批详情 */
async function getApprovalDetail() {
  processInstanceLoading.value = true;
  try {
    const param = {
      processInstanceId: props.id,
      activityId: props.activityId,
      taskId: props.taskId,
    };
    const data = await getApprovalDetailApi(param);
    if (!data) {
      ElMessage.error('查询不到审批详情信息！');
      return;
    }
    if (!data.processDefinition || !data.processInstance) {
      ElMessage.error('查询不到流程信息！');
      return;
    }

    processInstance.value = data.processInstance;
    processDefinition.value = data.processDefinition;
    revisionTaskId.value = data.revisionTaskId;
    revisionId.value = data.revisionId;

    // 设置表单信息
    if (processDefinition.value.formType === BpmModelFormType.NORMAL) {
      // 获取表单字段权限
      const formFieldsPermission = data.formFieldsPermission;
      fieldsPermission.value = formFieldsPermission;
      // 清空可编辑字段为空
      writableFields.splice(0);
      // 子表单的子字段权限需要在渲染前写入规则，所以包含子表单时，重新设置表单
      if (
        detailForm.value.rule?.length > 0 &&
        !hasSubForm(detailForm.value.rule)
      ) {
        // 避免刷新 form-create 显示不了
        detailForm.value.value = processInstance.value.formVariables;
      } else {
        setConfAndFields2(
          detailForm,
          processDefinition.value.formConf,
          processDefinition.value.formFields,
          processInstance.value.formVariables,
        );
        applySubFormsPermission(detailForm.value.rule, formFieldsPermission);
      }
      await nextTick();
      fApi.value?.btn.show(false);
      fApi.value?.resetBtn.show(false);
      fApi.value?.disabled(true);
      // 设置表单字段权限
      if (formFieldsPermission) {
        Object.keys(data.formFieldsPermission)
          .filter((item) => !isSubFieldPermissionField(item)) // 子表单的子字段权限，已写入规则
          .forEach((item) => {
            setFieldPermission(item, formFieldsPermission[item]);
          });
      }
    } else {
      // 注意：data.processDefinition.formCustomViewPath 是组件的全路径，例如说：/crm/contract/detail/index.vue
      BusinessFormComponent.value = registerComponent(
        data?.processDefinition?.formCustomViewPath || '',
      );
    }

    // 获取审批节点，显示 Timeline 的数据
    activityNodes.value = data.activityNodes;

    // 获取待办任务显示操作按钮
    operationButtonRef.value?.loadTodoTask(data.todoTask);
  } catch {
    ElMessage.error('获取审批详情失败！');
  } finally {
    processInstanceLoading.value = false;
  }
}

/** 获取流程模型视图*/
async function getProcessModelView() {
  if (BpmModelType.BPMN === processDefinition.value?.modelType) {
    // 重置，解决 BPMN 流程图刷新不会重新渲染问题
    processModelView.value = {
      bpmnXml: '',
    };
  }
  const data = await getProcessInstanceBpmnModelView(props.id);
  if (data) {
    processModelView.value = data;
  }
}

/** 设置表单权限 */
function setFieldPermission(field: string, permission: string) {
  if (permission === BpmFieldPermissionType.READ) {
    fApi.value?.disabled(true, field);
  }
  if (permission === BpmFieldPermissionType.WRITE) {
    fApi.value?.disabled(false, field);
    // 加入可以编辑的字段。子字段全部隐藏的子表单已经隐藏，不加入，避免提交看不到的值
    if (!fApi.value?.getRule(field)?.hidden) {
      writableFields.push(field);
    }
  }
  if (permission === BpmFieldPermissionType.NONE) {
    fApi.value?.hidden(true, field);
  }
}

/** 操作成功后刷新 */
const refresh = () => {
  // 重新获取详情
  getDetail();
  // 重新获取评论
  commentListRef.value?.getList();
};

/** 退回修改后，重新提交 */
async function handleResubmit() {
  if (!revisionTaskId.value) {
    return;
  }
  // 校验流程表单
  try {
    await fApi.value?.validate();
  } catch {
    ElMessage.warning('表单校验不通过，请先完善表单!!');
    return;
  }
  resubmitLoading.value = true;
  try {
    // 只提交可编辑的字段，后端会按退回目标节点的表单字段权限校验
    const variables: Record<string, any> = {};
    writableFields.forEach((field) => {
      variables[field] = fApi.value?.getValue(field);
    });
    await resubmitTask({
      taskId: revisionTaskId.value,
      revisionId: revisionId.value!,
      variables,
    });
    ElMessage.success('重新提交成功，等待审批人继续审批');
    // 只有待办权限的修改人，提交后不能再查看该流程详情，所以关闭当前页，回到待办列表
    if (!hasAccessByCodes(['bpm:process-instance:query'])) {
      await closeCurrentTab();
      await router.push({ name: 'BpmTodoTask' });
      return;
    }
    // 刷新后，后端不再返回 revisionTaskId，切换回普通的操作栏
    refresh();
  } finally {
    resubmitLoading.value = false;
  }
}

const [PrintModal, printModalApi] = useVbenModal({
  connectedComponent: ProcessPrint,
  destroyOnClose: true,
});

/** 打开打印对话框 */
function handlePrint() {
  printModalApi
    .setData({
      processInstanceId: props.id,
      fieldsPermission: fieldsPermission.value,
    })
    .open();
}

/** 监听 Tab 切换，当切换到 "record" 标签时刷新任务列表 */
watch(
  () => activeTab.value,
  async (newVal) => {
    if (newVal === 'record') {
      // 如果切换到流转记录标签，刷新任务列表
      await nextTick();
      taskListRef.value?.refresh();
    } else if (newVal === 'comment') {
      // 如果切换到流程评论标签，刷新评论列表
      await nextTick();
      commentListRef.value?.getList();
    }
  },
);

const loading = ref(false);

/** 初始化 */
onMounted(async () => {
  try {
    loading.value = true;
    await getDetail();
    // 获得用户列表
    userOptions.value = await getSimpleUserList();
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <Page auto-content-height v-loading="loading">
    <ElCard
      class="flex h-full flex-col"
      :body-style="{
        flex: 1,
        overflow: 'hidden',
        paddingTop: '12px',
        display: 'flex',
        flexDirection: 'column',
      }"
    >
      <template #header>
        <div class="flex items-center gap-4">
          <span class="text-gray-500">编号：{{ id || '-' }}</span>
          <IconifyIcon
            icon="lucide:printer"
            class="cursor-pointer hover:text-primary"
            @click="handlePrint"
          />
        </div>
      </template>

      <div class="flex h-full flex-col">
        <!-- 流程基本信息 -->
        <div class="flex flex-col gap-2">
          <div class="flex h-10 items-center gap-5">
            <div class="mb-1 text-2xl font-bold">
              {{ processInstance?.name }}
            </div>
            <DictTag
              v-if="processInstance?.status"
              :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS"
              :value="processInstance.status"
            />
          </div>

          <div class="flex h-12 items-center gap-5 text-sm">
            <div
              class="flex items-center gap-2 rounded-3xl bg-gray-100 px-2.5 py-1 dark:bg-gray-600"
            >
              <ElAvatar
                :size="28"
                v-if="processInstance?.startUser?.avatar"
                :src="processInstance?.startUser?.avatar"
              />
              <ElAvatar
                :size="28"
                v-else-if="processInstance?.startUser?.nickname"
              >
                {{ processInstance?.startUser?.nickname.substring(0, 1) }}
              </ElAvatar>
              <span class="text-sm">
                {{ processInstance?.startUser?.nickname }}
              </span>
            </div>
            <div class="text-gray-500">
              {{ formatDateTime(processInstance?.startTime) }} 提交
            </div>
          </div>

          <component
            v-if="processInstance?.status"
            :is="auditIconsMap[processInstance?.status]"
            class="absolute right-5 top-2.5 size-36"
          />
        </div>

        <!-- 流程操作 -->
        <div class="flex h-full flex-1 flex-col">
          <ElTabs v-model="activeTab">
            <ElTabPane label="审批详情" name="form" class="pb-20 pr-3">
              <ElRow :gutter="24">
                <ElCol
                  :xs="24"
                  :sm="24"
                  :md="18"
                  :lg="18"
                  :xl="16"
                  class="h-full"
                >
                  <!-- 流程表单 -->
                  <div
                    v-if="
                      processDefinition?.formType === BpmModelFormType.NORMAL
                    "
                  >
                    <form-create
                      v-model="detailForm.value"
                      v-model:api="fApi"
                      :option="detailForm.option"
                      :rule="detailForm.rule"
                    />
                  </div>
                  <div
                    v-else-if="
                      processDefinition?.formType === BpmModelFormType.CUSTOM
                    "
                  >
                    <BusinessFormComponent :id="processInstance?.businessKey" />
                  </div>
                </ElCol>
                <ElCol :xs="24" :sm="24" :md="6" :lg="6" :xl="8">
                  <div class="mt-2">
                    <ProcessInstanceTimeline :activity-nodes="activityNodes" />
                  </div>
                </ElCol>
              </ElRow>
            </ElTabPane>
            <ElTabPane
              label="流程图"
              name="diagram"
              :lazy="false"
              class="pb-20 pr-3"
            >
              <ProcessInstanceSimpleViewer
                v-show="
                  processDefinition.modelType &&
                  processDefinition.modelType === BpmModelType.SIMPLE
                "
                :loading="processInstanceLoading"
                :model-view="processModelView"
              />
              <ProcessInstanceBpmnViewer
                v-show="
                  processDefinition.modelType &&
                  processDefinition.modelType === BpmModelType.BPMN
                "
                :loading="processInstanceLoading"
                :model-view="processModelView"
              />
            </ElTabPane>
            <ElTabPane label="流转记录" name="record" class="pb-20 pr-3">
              <BpmProcessInstanceTaskList
                ref="taskListRef"
                :loading="processInstanceLoading"
                :id="id"
              />
            </ElTabPane>
            <ElTabPane label="流程评论" name="comment" class="pr-3">
              <BpmProcessInstanceCommentList
                ref="commentListRef"
                :loading="processInstanceLoading"
                :id="id"
              />
            </ElTabPane>
          </ElTabs>
        </div>
      </div>

      <template #footer>
        <div class="px-4">
          <ProcessInstanceOperationButton
            v-show="!revisionTaskId"
            ref="operationButtonRef"
            :process-instance="processInstance"
            :process-definition="processDefinition"
            :user-options="userOptions"
            :normal-form="detailForm"
            :normal-form-api="fApi"
            :writable-fields="writableFields"
            @success="refresh"
          />
          <!-- 退回修改：当前用户是修改人时，修改表单后重新提交。按钮权限和后端 /bpm/task/resubmit 一致 -->
          <div
            v-if="
              revisionTaskId &&
              hasAccessByCodes([
                'bpm:task:update',
                'bpm:process-instance:query',
              ])
            "
            class="flex h-[50px] items-center"
          >
            <ElButton
              type="primary"
              :loading="resubmitLoading"
              @click="handleResubmit"
            >
              <IconifyIcon icon="lucide:send" />
              <span class="ml-1">重新提交</span>
            </ElButton>
          </div>
        </div>
      </template>
    </ElCard>
    <!-- 打印对话框 -->
    <PrintModal />
  </Page>
</template>

<style lang="scss" scoped>
:deep(.el-tabs) {
  display: flex;
  flex-direction: column;
  height: 100%;
}

:deep(.el-card) {
  display: flex;
  flex-direction: column;
  height: 100%;
}

:deep(.el-card__body) {
  flex: 1;
  overflow: hidden;
}

:deep(.el-tabs__content) {
  display: flex;
  flex: 1;
  flex-direction: column;
  overflow-y: auto;
}

:deep(.el-tab-pane) {
  flex: 1;
  overflow-y: auto;
}

/* 流程图 tab 特殊处理：需要内部 flex 布局 */
:deep(#pane-diagram) {
  display: flex;
  flex-direction: column;
  overflow-y: auto;
}
</style>
