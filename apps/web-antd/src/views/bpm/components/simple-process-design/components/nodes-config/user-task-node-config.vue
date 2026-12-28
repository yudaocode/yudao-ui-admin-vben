<script setup lang="ts">
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { ComponentPublicInstance, Ref } from 'vue';

import type { ButtonSetting, SimpleFlowNode } from '../../consts';
import type { UserTaskFormType } from '../../helpers';

import {
  computed,
  inject,
  nextTick,
  onMounted,
  reactive,
  ref,
  watchEffect,
} from 'vue';

import { useVbenDrawer, useVbenModal } from '@vben/common-ui';
import {
  BpmCandidateStrategyEnum,
  BpmFieldPermissionType,
  BpmModelFormType,
  BpmNodeTypeEnum,
  BpmReturnApproveModeEnum,
  BpmUserTaskApproveMethodEnum,
  BpmUserTaskApproveTypeEnum,
  BpmUserTaskAssignEmptyHandlerTypeEnum,
  BpmUserTaskRejectHandlerTypeEnum,
  BpmUserTaskTimeoutHandlerTypeEnum,
  ProcessVariableEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { cloneDeep } from '@vben/utils';

import {
  Button,
  Col,
  Divider,
  Form,
  FormItem,
  Input,
  InputNumber,
  Radio,
  RadioButton,
  RadioGroup,
  Row,
  Select,
  SelectOption,
  Switch,
  TabPane,
  Tabs,
  Textarea,
  TreeSelect,
  TypographyText,
} from 'ant-design-vue';

import { ProcessExpressionSelectModal } from '#/views/bpm/process-expression/components';

import {
  APPROVE_METHODS,
  APPROVE_TYPE,
  ASSIGN_EMPTY_HANDLER_TYPES,
  ASSIGN_START_USER_HANDLER_TYPES,
  CANDIDATE_STRATEGY,
  DEFAULT_BUTTON_SETTING,
  MULTI_LEVEL_DEPT,
  NODE_AUTO_APPROVAL_TYPES,
  OPERATION_BUTTON_NAME,
  REJECT_HANDLER_TYPES,
  RETURN_APPROVE_MODES,
  SIMPLE_TIMEOUT_HANDLER_TYPES,
  TIME_UNIT_TYPES,
  TIMEOUT_HANDLER_TYPES,
  TimeUnitType,
  TRANSACTOR_DEFAULT_BUTTON_SETTING,
} from '../../consts';
import {
  useFormFieldsPermission,
  useNodeForm,
  useNodeName,
  useWatchNode,
} from '../../helpers';
import { convertTimeUnit, getApproveTypeText } from '../../utils';
import FieldsPermissionSetting from './modules/fields-permission-setting.vue';
import UserTaskListener from './modules/user-task-listener.vue';

defineOptions({ name: 'UserTaskNodeConfig' });

const props = defineProps<{
  flowNode: SimpleFlowNode;
}>();

const emits = defineEmits<{
  findReturnTaskNodes: [nodeList: SimpleFlowNode[]];
}>();

const deptLevelLabel = computed(() => {
  let label = '部门负责人来源';
  if (
    configForm.value.candidateStrategy ===
    BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
  ) {
    label = `${label}(指定部门向上)`;
  } else if (
    configForm.value.candidateStrategy ===
    BpmCandidateStrategyEnum.FORM_DEPT_LEADER
  ) {
    label = `${label}(表单内部门向上)`;
  } else {
    label = `${label}(发起人部门向上)`;
  }
  return label;
});

// 监控节点的变化
const currentNode = useWatchNode(props);
// 整个流程的节点树，用于选择超时自动跳转的节点
const processNodeTree = inject<Ref<SimpleFlowNode | undefined>>(
  'processNodeTree',
  ref(),
);
// 抽屉配置
const [Drawer, drawerApi] = useVbenDrawer({
  header: true,
  closable: true,
  title: '',
  onConfirm() {
    saveConfig();
  },
});

const [ExpressionSelectModal, expressionSelectModalApi] = useVbenModal({
  connectedComponent: ProcessExpressionSelectModal,
  destroyOnClose: true,
  showConfirmButton: false,
});

// 节点名称配置
const { nodeName, showInput, clickIcon, changeNodeName, inputRef } =
  useNodeName(BpmNodeTypeEnum.USER_TASK_NODE);

watchEffect(() => {
  void inputRef.value;
});

// 激活的 Tab 标签页
const activeTabName = ref('user');

// 表单字段权限设置
const {
  formType,
  fieldsPermissionConfig,
  formFieldOptions,
  getNodeConfigFormFields,
  getFieldsPermission,
} = useFormFieldsPermission(BpmFieldPermissionType.READ);

// 表单内用户字段选项, 必须是必填和用户选择器
const userFieldOnFormOptions = computed(() =>
  formFieldOptions.filter((item) => item.type === 'UserSelect'),
);

// 表单内部门字段选项, 必须是必填和部门选择器
const deptFieldOnFormOptions = computed(() =>
  formFieldOptions.filter((item) => item.type === 'DeptSelect'),
);

// 操作按钮设置
const {
  buttonsSetting,
  btnDisplayNameEdit,
  changeBtnDisplayName,
  btnDisplayNameBlurEvent,
  setInputRef,
} = useButtonsSetting();

const approveType = ref(BpmUserTaskApproveTypeEnum.USER);

// 审批人表单设置
const formRef = ref<FormInstance>(); // 表单 Ref
// 表单校验规则
const formRules: Record<string, Rule[]> = reactive({
  candidateStrategy: [
    { required: true, message: '审批人设置不能为空', trigger: 'change' },
  ],
  userIds: [{ required: true, message: '用户不能为空', trigger: 'change' }],
  roleIds: [{ required: true, message: '角色不能为空', trigger: 'change' }],
  deptIds: [{ required: true, message: '部门不能为空', trigger: 'change' }],
  userGroups: [
    { required: true, message: '用户组不能为空', trigger: 'change' },
  ],
  formUser: [
    { required: true, message: '表单内用户字段不能为空', trigger: 'change' },
  ],
  formDept: [
    { required: true, message: '表单内部门字段不能为空', trigger: 'change' },
  ],
  postIds: [{ required: true, message: '岗位不能为空', trigger: 'change' }],
  expression: [
    { required: true, message: '流程表达式不能为空', trigger: 'blur' },
  ],
  approveMethod: [
    { required: true, message: '多人审批方式不能为空', trigger: 'change' },
  ],
  approveRatio: [
    { required: true, message: '通过比例不能为空', trigger: 'blur' },
  ],
  returnNodeId: [
    { required: true, message: '驳回节点不能为空', trigger: 'change' },
  ],
  timeoutHandlerEnable: [{ required: true }],
  timeoutHandlerType: [{ required: true }],
  timeoutJumpNodeId: [
    { required: true, message: '跳转节点不能为空', trigger: 'change' },
    {
      validator: () => {
        if (
          configForm.value.timeoutHandlerType ===
            BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP &&
          !timeoutJumpSupported.value
        ) {
          return Promise.reject(
            new Error('当前节点位于并行分支、包容分支内，不支持自动跳转'),
          );
        }
        return Promise.resolve();
      },
      trigger: 'change',
    },
  ],
  timeDuration: [
    { required: true, message: '超时时间不能为空', trigger: 'blur' },
  ],
  maxRemindCount: [
    { required: true, message: '提醒次数不能为空', trigger: 'blur' },
  ],
  assignEmptyHandlerType: [{ required: true }],
  assignEmptyHandlerUserIds: [
    { required: true, message: '用户不能为空', trigger: 'change' },
  ],
  assignStartUserHandlerType: [{ required: true }],
});

const {
  configForm: tempConfigForm,
  roleOptions,
  postOptions,
  userOptions,
  userGroupOptions,
  deptTreeOptions,
  handleCandidateParam,
  parseCandidateParam,
  getShowText,
} = useNodeForm(currentNode.value.type);
const configForm = tempConfigForm as Ref<UserTaskFormType>;

/** 改变审批人设置策略 */
function changeCandidateStrategy() {
  configForm.value.userIds = [];
  configForm.value.deptIds = [];
  configForm.value.roleIds = [];
  configForm.value.postIds = [];
  configForm.value.userGroups = [];
  configForm.value.deptLevel = 1;
  configForm.value.formUser = '';
  configForm.value.formDept = '';
  configForm.value.expression = '';
  configForm.value.approveMethod =
    BpmUserTaskApproveMethodEnum.SEQUENTIAL_APPROVE;
}

/** 打开表达式选择弹窗 */
function openExpressionSelect() {
  expressionSelectModalApi.open();
}

/** 回填选中的表达式 */
function handleExpressionSelected(row: any) {
  configForm.value.expression = row?.expression ?? '';
}

/** 审批方式改变 */
function approveMethodChanged() {
  configForm.value.rejectHandlerType =
    BpmUserTaskRejectHandlerTypeEnum.FINISH_PROCESS;
  if (
    configForm.value.approveMethod ===
    BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO
  ) {
    configForm.value.approveRatio = 100;
  }
  formRef.value?.clearValidate('approveRatio');
}
// 审批拒绝 可退回的节点
const returnTaskList = ref<SimpleFlowNode[]>([]);
// 审批人超时未处理设置
const {
  timeoutHandlerChange,
  cTimeoutType,
  timeoutHandlerTypeChanged,
  timeUnit,
  timeUnitChange,
  isoTimeDuration,
  cTimeoutMaxRemindCount,
  timeoutHandlerTypes,
  timeoutJumpNodeList,
  timeoutJumpSupported,
  loadTimeoutJumpNodes,
  cTimeoutJumpNodeId,
} = useTimeoutHandler();

const userTaskListenerRef = ref<InstanceType<typeof UserTaskListener>>();

const nodeTypeName = computed(() =>
  currentNode.value.type === BpmNodeTypeEnum.TRANSACTOR_NODE ? '办理' : '审批',
); // 节点类型名称

/** 校验节点配置 */
async function validateConfig() {
  if (!formRef.value) {
    return false;
  }
  if (!userTaskListenerRef.value) {
    return false;
  }

  // 先进行表单验证，记录验证结果
  const userFormValid = await formRef.value.validate().catch(() => false);
  const listenerValid = await userTaskListenerRef.value
    .validate()
    .catch(() => false);
  // 如果监听器有错误，切换到监听器Tab
  if (!listenerValid) {
    activeTabName.value = 'listener';
    return false;
  }
  // 如果审批人表单有错误，切换到审批人Tab
  if (!userFormValid) {
    activeTabName.value = 'user';
    return false;
  }

  const showText = getShowText();
  if (!showText) {
    return false;
  }

  return true;
}

/** 保存配置 */
async function saveConfig() {
  // 如果不是人工审批，不执行校验，直接返回
  if (approveType.value !== BpmUserTaskApproveTypeEnum.USER) {
    currentNode.value.name = nodeName.value!;
    currentNode.value.approveType = approveType.value;
    // 自动跳转仅对人工审批生效，切换为自动通过/拒绝时清除；原有的提醒/同意/拒绝配置保持不变
    if (
      currentNode.value.timeoutHandler?.type ===
      BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP
    ) {
      currentNode.value.timeoutHandler = { enable: false };
    }
    currentNode.value.showText = getApproveTypeText(approveType.value);
    drawerApi.close();
    return true;
  }
  // 执行校验
  if (!(await validateConfig())) {
    return false;
  }
  // 设置审批节点名称
  currentNode.value.name = nodeName.value!;
  // 设置审批类型
  currentNode.value.approveType = approveType.value;
  // 设置审批人设置策略
  currentNode.value.candidateStrategy = configForm.value.candidateStrategy;
  // 处理 candidateParam 参数
  currentNode.value.candidateParam = handleCandidateParam();
  // 设置审批方式
  currentNode.value.approveMethod = configForm.value.approveMethod;
  if (
    configForm.value.approveMethod ===
    BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO
  ) {
    currentNode.value.approveRatio = configForm.value.approveRatio;
  }
  // 设置拒绝处理
  currentNode.value.rejectHandler = {
    type: configForm.value.rejectHandlerType!,
    returnNodeId: configForm.value.returnNodeId,
  };
  currentNode.value.returnApproveMode =
    configForm.value.returnApproveMode ?? BpmReturnApproveModeEnum.RESTART;
  // 设置超时处理
  currentNode.value.timeoutHandler = {
    enable: configForm.value.timeoutHandlerEnable!,
    type: cTimeoutType.value,
    timeDuration: isoTimeDuration.value,
    maxRemindCount: cTimeoutMaxRemindCount.value,
    jumpNodeId: cTimeoutJumpNodeId.value,
  };
  // 设置审批人为空时
  currentNode.value.assignEmptyHandler = {
    type: configForm.value.assignEmptyHandlerType!,
    userIds:
      configForm.value.assignEmptyHandlerType ===
      BpmUserTaskAssignEmptyHandlerTypeEnum.ASSIGN_USER
        ? configForm.value.assignEmptyHandlerUserIds
        : undefined,
  };
  // 设置审批人与发起人相同时
  currentNode.value.assignStartUserHandlerType =
    configForm.value.assignStartUserHandlerType;
  // 设置自动去重：跟随流程设置时，不保存该字段
  if (configForm.value.autoApprovalType === '') {
    delete currentNode.value.autoApprovalType;
  } else {
    currentNode.value.autoApprovalType = configForm.value.autoApprovalType;
  }
  // 设置表单权限
  currentNode.value.fieldsPermission = getFieldsPermission();
  // 设置按钮权限
  currentNode.value.buttonsSetting = buttonsSetting.value;
  // 创建任务监听器
  currentNode.value.taskCreateListener = {
    enable: configForm.value.taskCreateListenerEnable ?? false,
    path: configForm.value.taskCreateListenerPath,
    header: configForm.value.taskCreateListener?.header,
    body: configForm.value.taskCreateListener?.body,
  };
  // 指派任务监听器
  currentNode.value.taskAssignListener = {
    enable: configForm.value.taskAssignListenerEnable ?? false,
    path: configForm.value.taskAssignListenerPath,
    header: configForm.value.taskAssignListener?.header,
    body: configForm.value.taskAssignListener?.body,
  };
  // 完成任务监听器
  currentNode.value.taskCompleteListener = {
    enable: configForm.value.taskCompleteListenerEnable ?? false,
    path: configForm.value.taskCompleteListenerPath,
    header: configForm.value.taskCompleteListener?.header,
    body: configForm.value.taskCompleteListener?.body,
  };
  // 签名
  currentNode.value.signEnable = configForm.value.signEnable;
  // 审批意见
  currentNode.value.reasonRequire = configForm.value.reasonRequire;
  // 跳过表达式
  currentNode.value.skipExpression = configForm.value.skipExpression;
  currentNode.value.showText = getShowText();
  drawerApi.close();
  return true;
}

/** 显示审批节点配置， 由父组件传过来 */
function showUserTaskNodeConfig(node: SimpleFlowNode) {
  nodeName.value = node.name;
  // 1 审批类型
  approveType.value =
    node?.approveType === undefined
      ? BpmUserTaskApproveTypeEnum.USER
      : node.approveType;
  // 1.1 设置审批超时处理：先于非人工审批的提前返回，从节点回填，避免取消的草稿在切换为人工审批后复活
  configForm.value.timeoutHandlerEnable = node.timeoutHandler?.enable;
  if (node.timeoutHandler?.enable && node.timeoutHandler?.timeDuration) {
    const strTimeDuration = node.timeoutHandler.timeDuration;
    const parseTime = strTimeDuration.match(/\d+/)?.[0] ?? '';
    const parseTimeUnit = strTimeDuration.slice(-1);
    configForm.value.timeDuration = Number.parseInt(parseTime);
    timeUnit.value = convertTimeUnit(parseTimeUnit);
  }
  configForm.value.timeoutHandlerType = node.timeoutHandler?.type;
  configForm.value.maxRemindCount = node.timeoutHandler?.maxRemindCount;
  configForm.value.timeoutJumpNodeId = node.timeoutHandler?.jumpNodeId;
  loadTimeoutJumpNodes();
  // 1.2 设置自动去重：先于非人工审批的提前返回，避免切换为人工审批后丢失原值
  configForm.value.autoApprovalType = node.autoApprovalType ?? '';
  // 如果审批类型不是人工审批返回
  if (approveType.value !== BpmUserTaskApproveTypeEnum.USER) {
    drawerApi.open();
    return;
  }

  // 2.1 审批人设置
  configForm.value.candidateStrategy = node.candidateStrategy!;
  // 解析候选人参数
  parseCandidateParam(node.candidateStrategy!, node?.candidateParam);
  // 2.2 设置审批方式
  configForm.value.approveMethod = node.approveMethod!;
  if (node.approveMethod === BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO) {
    configForm.value.approveRatio = node.approveRatio!;
  }
  // 2.3 设置审批拒绝处理
  configForm.value.rejectHandlerType = node.rejectHandler?.type;
  configForm.value.returnApproveMode =
    node.returnApproveMode ?? BpmReturnApproveModeEnum.RESTART;
  configForm.value.returnNodeId = node.rejectHandler?.returnNodeId;
  const matchNodeList: SimpleFlowNode[] = [];
  emits('findReturnTaskNodes', matchNodeList);
  returnTaskList.value = matchNodeList;
  // 2.5 设置审批人为空时
  configForm.value.assignEmptyHandlerType = node.assignEmptyHandler?.type;
  configForm.value.assignEmptyHandlerUserIds = node.assignEmptyHandler?.userIds;
  // 2.6 设置用户任务的审批人与发起人相同时
  configForm.value.assignStartUserHandlerType = node.assignStartUserHandlerType;
  // 3. 操作按钮设置
  buttonsSetting.value =
    cloneDeep(node.buttonsSetting) ||
    (node.type === BpmNodeTypeEnum.TRANSACTOR_NODE
      ? TRANSACTOR_DEFAULT_BUTTON_SETTING
      : DEFAULT_BUTTON_SETTING);
  // 4. 表单字段权限配置
  getNodeConfigFormFields(node.fieldsPermission);
  // 5. 监听器
  // 5.1 创建任务
  configForm.value.taskCreateListenerEnable = node.taskCreateListener?.enable;
  configForm.value.taskCreateListenerPath = node.taskCreateListener?.path;
  configForm.value.taskCreateListener = {
    header: node.taskCreateListener?.header ?? [],
    body: node.taskCreateListener?.body ?? [],
  };
  // 5.2 指派任务
  configForm.value.taskAssignListenerEnable = node.taskAssignListener?.enable;
  configForm.value.taskAssignListenerPath = node.taskAssignListener?.path;
  configForm.value.taskAssignListener = {
    header: node.taskAssignListener?.header ?? [],
    body: node.taskAssignListener?.body ?? [],
  };
  // 5.3 完成任务
  configForm.value.taskCompleteListenerEnable =
    node.taskCompleteListener?.enable;
  configForm.value.taskCompleteListenerPath = node.taskCompleteListener?.path;
  configForm.value.taskCompleteListener = {
    header: node.taskCompleteListener?.header ?? [],
    body: node.taskCompleteListener?.body ?? [],
  };
  // 6. 签名
  configForm.value.signEnable = node?.signEnable ?? false;
  // 7. 审批意见
  configForm.value.reasonRequire = node?.reasonRequire ?? false;
  // 8. 跳过表达式
  configForm.value.skipExpression = node?.skipExpression ?? '';
  drawerApi.open();
}

/** 操作按钮设置 */
function useButtonsSetting() {
  const buttonsSetting = ref<ButtonSetting[]>();
  // 操作按钮显示名称可编辑
  const btnDisplayNameEdit = ref<boolean[]>([]);
  // 输入框的引用数组 - 内部使用，不暴露出去
  const _btnDisplayNameInputRefs = ref<Array<HTMLInputElement | null>>([]);

  const changeBtnDisplayName = (index: number) => {
    btnDisplayNameEdit.value[index] = true;
    // 输入框自动聚集
    nextTick(() => {
      if (_btnDisplayNameInputRefs.value[index]) {
        _btnDisplayNameInputRefs.value[index]?.focus();
      }
    });
  };

  const btnDisplayNameBlurEvent = (index: number) => {
    btnDisplayNameEdit.value[index] = false;
    const buttonItem = buttonsSetting.value![index];
    if (buttonItem) {
      buttonItem.displayName =
        buttonItem.displayName || OPERATION_BUTTON_NAME.get(buttonItem.id)!;
    }
  };

  /** 记录按钮名称输入框的引用 */
  const setInputRef = (
    el: ComponentPublicInstance | Element | null,
    index: number,
  ) => {
    _btnDisplayNameInputRefs.value[index] = el as HTMLInputElement;
  };

  return {
    buttonsSetting,
    btnDisplayNameEdit,
    changeBtnDisplayName,
    btnDisplayNameBlurEvent,
    setInputRef,
  };
}

/** 审批人超时未处理配置 */
function useTimeoutHandler() {
  // 时间单位
  const timeUnit = ref(TimeUnitType.HOUR);

  /** 超时开关改变 */
  const timeoutHandlerChange = () => {
    if (configForm.value.timeoutHandlerEnable) {
      timeUnit.value = 2;
      configForm.value.timeDuration = 6;
      configForm.value.timeoutHandlerType = 1;
      configForm.value.maxRemindCount = 1;
    }
  };
  // 超时执行的动作
  const cTimeoutType = computed(() => {
    if (!configForm.value.timeoutHandlerEnable) {
      return undefined;
    }
    return configForm.value.timeoutHandlerType;
  });

  /** 超时处理动作改变 */
  const timeoutHandlerTypeChanged = () => {
    if (
      configForm.value.timeoutHandlerType ===
      BpmUserTaskTimeoutHandlerTypeEnum.REMINDER
    ) {
      configForm.value.maxRemindCount = 1; // 超时提醒次数，默认为1
    }
  };

  /** 时间单位改变 */
  const timeUnitChange = () => {
    // 分钟，默认是 60 分钟
    if (timeUnit.value === TimeUnitType.MINUTE) {
      configForm.value.timeDuration = 60;
    }
    // 小时，默认是 6 个小时
    if (timeUnit.value === TimeUnitType.HOUR) {
      configForm.value.timeDuration = 6;
    }
    // 天， 默认 1 天
    if (timeUnit.value === TimeUnitType.DAY) {
      configForm.value.timeDuration = 1;
    }
  };
  // 超时时间的 ISO 表示
  const isoTimeDuration = computed(() => {
    if (!configForm.value.timeoutHandlerEnable) {
      return undefined;
    }
    let strTimeDuration = 'P';
    if (timeUnit.value === TimeUnitType.MINUTE) {
      strTimeDuration += `T${configForm.value.timeDuration}M`;
    }
    if (timeUnit.value === TimeUnitType.HOUR) {
      strTimeDuration += `T${configForm.value.timeDuration}H`;
    }
    if (timeUnit.value === TimeUnitType.DAY) {
      strTimeDuration += `${configForm.value.timeDuration}D`;
    }
    return strTimeDuration;
  });

  // 超时最大提醒次数
  const cTimeoutMaxRemindCount = computed(() => {
    if (!configForm.value.timeoutHandlerEnable) {
      return undefined;
    }
    if (
      configForm.value.timeoutHandlerType !==
      BpmUserTaskTimeoutHandlerTypeEnum.REMINDER
    ) {
      return undefined;
    }
    return configForm.value.maxRemindCount;
  });

  // 自动跳转可选的目标节点：其它人工审批的审批节点，并且当前节点、目标节点都不能位于并行分支、包容分支内
  // 原因是：并行分支、包容分支内可能有多个任务同时进行，跳转后其它分支的任务会挂起，或者在聚合时重复执行后续节点
  // 目标节点的审批人不能是自选：跨分支跳转时，没有经过选择审批人的环节
  const timeoutJumpNodeList = ref<SimpleFlowNode[]>([]);
  // 当前节点是否支持自动跳转
  const timeoutJumpSupported = ref(true);
  function loadTimeoutJumpNodes() {
    const jumpNodes: SimpleFlowNode[] = [];
    let supported = true;
    traverseNodeWithConcurrent(
      processNodeTree.value,
      false,
      (node, concurrent) => {
        if (node.id === currentNode.value.id) {
          supported = !concurrent;
        } else if (
          !concurrent &&
          node.type === BpmNodeTypeEnum.USER_TASK_NODE &&
          node.approveType === BpmUserTaskApproveTypeEnum.USER &&
          node.candidateStrategy !==
            BpmCandidateStrategyEnum.APPROVE_USER_SELECT &&
          node.candidateStrategy !== BpmCandidateStrategyEnum.START_USER_SELECT
        ) {
          jumpNodes.push(node);
        }
      },
    );
    timeoutJumpNodeList.value = jumpNodes;
    timeoutJumpSupported.value = supported;
    // 目标节点已经被删除、或者不再满足条件时，需要重新选择
    if (
      !jumpNodes.some((node) => node.id === configForm.value.timeoutJumpNodeId)
    ) {
      configForm.value.timeoutJumpNodeId = undefined;
    }
  }
  // 超时执行动作的选项：不支持时，不展示【自动跳转】；已经配置的，仍然展示，便于修改
  const timeoutHandlerTypes = computed(() => {
    if (
      timeoutJumpSupported.value ||
      configForm.value.timeoutHandlerType ===
        BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP
    ) {
      return SIMPLE_TIMEOUT_HANDLER_TYPES;
    }
    return TIMEOUT_HANDLER_TYPES;
  });
  // 超时自动跳转的目标节点
  const cTimeoutJumpNodeId = computed(() => {
    if (cTimeoutType.value !== BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP) {
      return undefined;
    }
    return configForm.value.timeoutJumpNodeId;
  });

  return {
    timeoutHandlerChange,
    cTimeoutType,
    timeoutHandlerTypeChanged,
    timeUnit,
    timeUnitChange,
    isoTimeDuration,
    cTimeoutMaxRemindCount,
    timeoutHandlerTypes,
    timeoutJumpNodeList,
    timeoutJumpSupported,
    loadTimeoutJumpNodes,
    cTimeoutJumpNodeId,
  };
}

/** 遍历节点，并标记节点是否位于并行分支、包容分支内 */
function traverseNodeWithConcurrent(
  node: SimpleFlowNode | undefined,
  concurrent: boolean,
  callback: (node: SimpleFlowNode, concurrent: boolean) => void,
) {
  if (!node || !node.id) {
    return;
  }
  callback(node, concurrent);
  // 分支节点：遍历每个分支。并行分支、包容分支的分支内，可能同时执行
  if (node.conditionNodes && node.conditionNodes.length > 0) {
    const branchConcurrent =
      concurrent ||
      node.type === BpmNodeTypeEnum.PARALLEL_BRANCH_NODE ||
      node.type === BpmNodeTypeEnum.INCLUSIVE_BRANCH_NODE;
    node.conditionNodes.forEach((item) =>
      traverseNodeWithConcurrent(item.childNode, branchConcurrent, callback),
    );
  }
  // 子节点：分支节点的子节点，在分支聚合之后执行，与分支节点自身一致
  traverseNodeWithConcurrent(node.childNode, concurrent, callback);
}

/** 初始化 */
onMounted(() => {
  // 固定添加发起人ID字段
  formFieldOptions.unshift({
    field: ProcessVariableEnum.START_USER_ID,
    title: '发起人',
    type: 'UserSelect',
    required: true,
  });
});

defineExpose({ showUserTaskNodeConfig });
</script>
<template>
  <Drawer class="w-2/5">
    <template #title>
      <div class="config-header">
        <Input
          v-if="showInput"
          ref="inputRef"
          type="text"
          class="focus:border-blue-500 focus:shadow-[0_0_0_2px_rgba(24,144,255,0.2)] focus:outline-none"
          @blur="changeNodeName()"
          @press-enter="changeNodeName()"
          v-model:value="nodeName"
          :placeholder="nodeName"
        />
        <div v-else class="node-name">
          {{ nodeName }}
          <IconifyIcon class="ml-1" icon="lucide:edit-3" @click="clickIcon()" />
        </div>
      </div>
    </template>
    <div
      v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE"
      class="mb-3 flex items-center"
    >
      <span class="mr-3 text-base">审批类型 :</span>
      <RadioGroup v-model:value="approveType">
        <RadioButton
          v-for="(item, index) in APPROVE_TYPE"
          :key="index"
          :value="item.value"
          :label="item.value"
        >
          {{ item.label }}
        </RadioButton>
      </RadioGroup>
    </div>
    <Tabs
      v-model:active-key="activeTabName"
      v-if="approveType === BpmUserTaskApproveTypeEnum.USER"
    >
      <TabPane :tab="`${nodeTypeName}人`" key="user">
        <div>
          <Form
            ref="formRef"
            :model="configForm"
            :label-wrap="true"
            :label-col="{ span: 24 }"
            :wrapper-col="{ span: 24 }"
            :rules="formRules"
          >
            <!-- 审批/办理 人设置 -->
            <FormItem :label="`${nodeTypeName}人设置`" name="candidateStrategy">
              <RadioGroup
                v-model:value="configForm.candidateStrategy"
                @change="changeCandidateStrategy"
              >
                <Row :gutter="[0, 8]">
                  <Col
                    v-for="(dict, index) in CANDIDATE_STRATEGY"
                    :key="index"
                    :span="8"
                  >
                    <Radio :value="dict.value" :label="dict.value">
                      {{ dict.label }}
                    </Radio>
                  </Col>
                </Row>
              </RadioGroup>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy === BpmCandidateStrategyEnum.ROLE
              "
              label="指定角色"
              name="roleIds"
            >
              <Select
                v-model:value="configForm.roleIds"
                allow-clear
                mode="multiple"
              >
                <SelectOption
                  v-for="item in roleOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                >
                  {{ item.name }}
                </SelectOption>
              </Select>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy ===
                  BpmCandidateStrategyEnum.DEPT_MEMBER ||
                configForm.candidateStrategy ===
                  BpmCandidateStrategyEnum.DEPT_LEADER ||
                configForm.candidateStrategy ===
                  BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
              "
              label="指定部门"
              name="deptIds"
            >
              <TreeSelect
                v-model:value="configForm.deptIds"
                :tree-data="deptTreeOptions"
                :field-names="{
                  label: 'name',
                  value: 'id',
                  children: 'children',
                }"
                empty-text="加载中，请稍后"
                multiple
                :check-strictly="true"
                allow-clear
                tree-checkable
              />
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy === BpmCandidateStrategyEnum.POST
              "
              label="指定岗位"
              name="postIds"
            >
              <Select
                v-model:value="configForm.postIds"
                allow-clear
                mode="multiple"
              >
                <SelectOption
                  v-for="item in postOptions"
                  :key="item.id"
                  :disabled="item.disabled"
                  :label="item.name"
                  :value="item.id!"
                >
                  {{ item.name }}
                </SelectOption>
              </Select>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy === BpmCandidateStrategyEnum.USER
              "
              label="指定用户"
              name="userIds"
            >
              <Select
                v-model:value="configForm.userIds"
                allow-clear
                mode="multiple"
              >
                <SelectOption
                  v-for="item in userOptions"
                  :key="item.id"
                  :label="item.nickname"
                  :value="item.id"
                >
                  {{ item.nickname }}
                </SelectOption>
              </Select>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.USER_GROUP
              "
              label="指定用户组"
              name="userGroups"
            >
              <Select
                v-model:value="configForm.userGroups"
                allow-clear
                mode="multiple"
              >
                <SelectOption
                  v-for="item in userGroupOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                  :disabled="item.disabled"
                >
                  {{ item.name }}
                </SelectOption>
              </Select>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.FORM_USER
              "
              label="表单内用户字段"
              name="formUser"
            >
              <Select v-model:value="configForm.formUser" allow-clear>
                <SelectOption
                  v-for="(item, idx) in userFieldOnFormOptions"
                  :key="idx"
                  :label="item.title"
                  :value="item.field"
                  :disabled="!item.required"
                >
                  {{ item.title }}
                </SelectOption>
              </Select>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.FORM_DEPT_LEADER
              "
              label="表单内部门字段"
              name="formDept"
            >
              <Select v-model:value="configForm.formDept" allow-clear>
                <SelectOption
                  v-for="(item, idx) in deptFieldOnFormOptions"
                  :key="idx"
                  :label="item.title"
                  :value="item.field"
                  :disabled="!item.required"
                >
                  {{ item.title }}
                </SelectOption>
              </Select>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy ===
                  BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER ||
                configForm.candidateStrategy ===
                  BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
                configForm.candidateStrategy ===
                  BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER ||
                configForm.candidateStrategy ===
                  BpmCandidateStrategyEnum.FORM_DEPT_LEADER
              "
              :label="deptLevelLabel!"
              name="deptLevel"
            >
              <Select v-model:value="configForm.deptLevel" allow-clear>
                <SelectOption
                  v-for="(item, index) in MULTI_LEVEL_DEPT"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                >
                  {{ item.label }}
                </SelectOption>
              </Select>
            </FormItem>
            <FormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.EXPRESSION
              "
              label="流程表达式"
              name="expression"
            >
              <div class="flex gap-2">
                <Textarea v-model:value="configForm.expression" :rows="2" />
                <div class="flex flex-col gap-2">
                  <Button type="primary" @click="openExpressionSelect">
                    选择
                  </Button>
                  <Button @click="configForm.expression = ''">清空</Button>
                </div>
              </div>
            </FormItem>
            <!-- 多人审批/办理 方式 -->
            <FormItem :label="`多人${nodeTypeName}方式`" name="approveMethod">
              <RadioGroup
                v-model:value="configForm.approveMethod"
                @change="approveMethodChanged"
              >
                <Row :gutter="[0, 8]">
                  <Col
                    :span="24"
                    v-for="(item, index) in APPROVE_METHODS"
                    :key="index"
                  >
                    <div class="flex items-center">
                      <Radio :value="item.value" :label="item.value">
                        {{ item.label }}
                      </Radio>
                      <InputNumber
                        v-if="
                          item.value ===
                            BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO &&
                          configForm.approveMethod ===
                            BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO
                        "
                        v-model:value="configForm.approveRatio"
                        :min="10"
                        :max="100"
                        :step="10"
                        size="small"
                      />
                    </div>
                  </Col>
                </Row>
              </RadioGroup>
            </FormItem>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <Divider content-position="left">审批人拒绝时</Divider>
              <FormItem name="rejectHandlerType">
                <RadioGroup
                  v-model:value="configForm.rejectHandlerType"
                  class="w-full"
                >
                  <Row :gutter="24">
                    <Col
                      :span="8"
                      v-for="(item, index) in REJECT_HANDLER_TYPES"
                      :key="index"
                    >
                      <Radio :value="item.value" :label="item.label">
                        {{ item.label }}
                      </Radio>
                    </Col>
                  </Row>
                </RadioGroup>
              </FormItem>

              <FormItem
                v-if="
                  configForm.rejectHandlerType ===
                  BpmUserTaskRejectHandlerTypeEnum.RETURN_USER_TASK
                "
                label="驳回节点"
                name="returnNodeId"
              >
                <Select v-model:value="configForm.returnNodeId" allow-clear>
                  <SelectOption
                    v-for="item in returnTaskList"
                    :key="item.id"
                    :label="item.name"
                    :value="item.id"
                  >
                    {{ item.name }}
                  </SelectOption>
                </Select>
              </FormItem>
            </div>

            <!-- 仅流程表单支持：修改人只能修改目标节点有编辑权限的表单字段 -->
            <div
              v-if="
                currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE &&
                formType === BpmModelFormType.NORMAL
              "
            >
              <Divider content-position="left">退回后的审批方式</Divider>
              <FormItem name="returnApproveMode">
                <RadioGroup
                  v-model:value="configForm.returnApproveMode"
                  class="flex flex-col gap-2"
                >
                  <Radio
                    v-for="item in RETURN_APPROVE_MODES"
                    :key="item.value"
                    :value="item.value"
                  >
                    {{ item.label }}
                  </Radio>
                </RadioGroup>
                <div class="mt-1 text-xs text-gray-500">
                  从当前节点审批：退回后由目标节点审批通过的处理人修改表单并重新提交，再回到当前节点审批
                </div>
                <div class="text-xs text-gray-500">
                  仅当前节点只有一位审批人时生效；多人审批（会签、或签、依次审批）、加签中的任务，或目标节点没有处理人（例如自动通过）时，仍重新依次审批
                </div>
              </FormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <Divider content-position="left">审批人超时未处理时</Divider>
              <FormItem
                label="启用开关"
                name="timeoutHandlerEnable"
                label-align="left"
                :label-col="{ span: 6 }"
                :wrapper-col="{ span: 4 }"
              >
                <Switch
                  v-model:checked="configForm.timeoutHandlerEnable"
                  checked-children="开"
                  un-checked-children="关"
                  @change="timeoutHandlerChange"
                />
              </FormItem>
              <FormItem
                label="执行动作"
                name="timeoutHandlerType"
                v-if="configForm.timeoutHandlerEnable"
                label-align="left"
                :label-col="{ span: 6 }"
                :wrapper-col="{ span: 18 }"
              >
                <RadioGroup
                  v-model:value="configForm.timeoutHandlerType"
                  @change="timeoutHandlerTypeChanged"
                >
                  <RadioButton
                    v-for="item in timeoutHandlerTypes"
                    :key="item.value"
                    :value="item.value"
                    :label="item.label"
                  >
                    {{ item.label }}
                  </RadioButton>
                </RadioGroup>
              </FormItem>
              <FormItem
                v-if="
                  configForm.timeoutHandlerEnable &&
                  configForm.timeoutHandlerType ===
                    BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP
                "
                label="跳转节点"
                name="timeoutJumpNodeId"
                label-align="left"
                :label-col="{ span: 6 }"
                :wrapper-col="{ span: 18 }"
              >
                <Select
                  v-model:value="configForm.timeoutJumpNodeId"
                  placeholder="请选择跳转的审批节点"
                  option-filter-prop="label"
                  allow-clear
                  show-search
                >
                  <SelectOption
                    v-for="item in timeoutJumpNodeList"
                    :key="item.id"
                    :label="item.name"
                    :value="item.id"
                  >
                    {{ item.name }}
                  </SelectOption>
                </Select>
                <div
                  v-if="!timeoutJumpSupported"
                  class="mt-1 text-xs text-red-500"
                >
                  当前节点位于并行分支、包容分支内，不支持自动跳转，请修改执行动作
                </div>
                <div class="mt-1 text-xs text-gray-500">
                  可跳转到其它条件分支的人工审批节点；不支持并行、包容分支内的节点，以及审批人自选、发起人自选的节点
                </div>
              </FormItem>
              <FormItem
                label="超时时间设置"
                v-if="configForm.timeoutHandlerEnable"
                label-align="left"
                class="h-8"
                :label-col="{ span: 6 }"
                :wrapper-col="{ span: 18 }"
              >
                <Row>
                  <Col>
                    <TypographyText class="mr-2 mt-2 inline-flex text-sm">
                      当超过
                    </TypographyText>
                  </Col>
                  <Col>
                    <FormItem name="timeDuration">
                      <InputNumber
                        class="mr-2 mt-0.5"
                        v-model:value="configForm.timeDuration"
                        :min="1"
                      />
                    </FormItem>
                  </Col>
                  <Col>
                    <Select
                      v-model:value="timeUnit"
                      class="mr-2"
                      :style="{ width: '100px' }"
                      @change="timeUnitChange"
                    >
                      <SelectOption
                        v-for="item in TIME_UNIT_TYPES"
                        :key="item.value"
                        :label="item.label"
                        :value="item.value"
                      >
                        {{ item.label }}
                      </SelectOption>
                    </Select>
                    <TypographyText class="mr-2 mt-2 inline-flex text-sm">
                      未处理
                    </TypographyText>
                  </Col>
                </Row>
              </FormItem>
              <FormItem
                label="最大提醒次数"
                name="maxRemindCount"
                v-if="
                  configForm.timeoutHandlerEnable &&
                  configForm.timeoutHandlerType === 1
                "
                label-align="left"
                :label-col="{ span: 6 }"
                :wrapper-col="{ span: 18 }"
              >
                <InputNumber
                  v-model:value="configForm.maxRemindCount"
                  :min="1"
                  :max="10"
                />
              </FormItem>
            </div>

            <Divider content-position="left">
              {{ nodeTypeName }}人为空时
            </Divider>
            <FormItem name="assignEmptyHandlerType">
              <RadioGroup v-model:value="configForm.assignEmptyHandlerType">
                <Row :gutter="[0, 16]">
                  <Col
                    :span="24"
                    v-for="(item, index) in ASSIGN_EMPTY_HANDLER_TYPES"
                    :key="index"
                  >
                    <Radio :value="item.value" :label="item.label">
                      {{ item.label }}
                    </Radio>
                  </Col>
                </Row>
              </RadioGroup>
            </FormItem>
            <FormItem
              v-if="
                configForm.assignEmptyHandlerType ===
                BpmUserTaskAssignEmptyHandlerTypeEnum.ASSIGN_USER
              "
              label="指定用户"
              name="assignEmptyHandlerUserIds"
            >
              <Select
                v-model:value="configForm.assignEmptyHandlerUserIds"
                allow-clear
                mode="multiple"
              >
                <SelectOption
                  v-for="item in userOptions"
                  :key="item.id"
                  :label="item.nickname"
                  :value="item.id"
                >
                  {{ item.nickname }}
                </SelectOption>
              </Select>
            </FormItem>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <Divider content-position="left">
                审批人与提交人为同一人时
              </Divider>
              <FormItem name="assignStartUserHandlerType">
                <RadioGroup
                  v-model:value="configForm.assignStartUserHandlerType"
                >
                  <Row :gutter="[0, 16]">
                    <Col
                      :span="24"
                      v-for="(item, index) in ASSIGN_START_USER_HANDLER_TYPES"
                      :key="index"
                    >
                      <Radio :value="item.value" :label="item.label">
                        {{ item.label }}
                      </Radio>
                    </Col>
                  </Row>
                </RadioGroup>
              </FormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <Divider content-position="left">自动去重</Divider>
              <FormItem name="autoApprovalType">
                <RadioGroup v-model:value="configForm.autoApprovalType">
                  <Row :gutter="[0, 16]">
                    <Col
                      :span="24"
                      v-for="item in NODE_AUTO_APPROVAL_TYPES"
                      :key="item.value"
                    >
                      <Radio :value="item.value">
                        {{ item.label }}
                      </Radio>
                    </Col>
                  </Row>
                </RadioGroup>
                <div class="mt-2">
                  <TypographyText type="secondary">
                    仅对当前节点生效
                  </TypographyText>
                </div>
              </FormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <Divider content-position="left">是否需要签名</Divider>
              <FormItem name="signEnable">
                <Switch
                  v-model:checked="configForm.signEnable"
                  checked-children="是"
                  un-checked-children="否"
                />
              </FormItem>
            </div>

            <div v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE">
              <Divider content-position="left">审批意见</Divider>
              <FormItem name="reasonRequire">
                <Switch
                  v-model:checked="configForm.reasonRequire"
                  checked-children="必填"
                  un-checked-children="非必填"
                />
              </FormItem>
            </div>
            <div>
              <Divider content-position="left">跳过表达式</Divider>
              <FormItem prop="skipExpression">
                <Textarea
                  v-model:value="configForm.skipExpression"
                  allow-clear
                  :rows="2"
                />
              </FormItem>
            </div>
          </Form>
        </div>
      </TabPane>
      <TabPane
        tab="操作按钮设置"
        v-if="currentNode.type === BpmNodeTypeEnum.USER_TASK_NODE"
        key="buttons"
      >
        <div class="p-1">
          <div class="mb-4 text-base font-bold">操作按钮</div>

          <!-- 表头 -->
          <Row class="border border-gray-200 px-4 py-3">
            <Col :span="8" class="font-bold">操作按钮</Col>
            <Col :span="12" class="font-bold">显示名称</Col>
            <Col :span="4" class="flex items-center justify-center font-bold">
              启用
            </Col>
          </Row>

          <!-- 表格内容 -->
          <div v-for="(item, index) in buttonsSetting" :key="index">
            <Row class="border border-t-0 border-gray-200 px-4 py-2">
              <Col :span="8" class="flex items-center truncate">
                {{ OPERATION_BUTTON_NAME.get(item.id) }}
              </Col>
              <Col :span="12" class="flex items-center">
                <Input
                  v-if="btnDisplayNameEdit[index]"
                  :ref="(el) => setInputRef(el, index)"
                  type="text"
                  class="max-w-32 focus:border-blue-500 focus:shadow-[0_0_0_2px_rgba(24,144,255,0.2)] focus:outline-none"
                  @blur="btnDisplayNameBlurEvent(index)"
                  @press-enter="btnDisplayNameBlurEvent(index)"
                  v-model:value="item.displayName"
                  :placeholder="item.displayName"
                />
                <Button v-else text @click="changeBtnDisplayName(index)">
                  <div class="flex items-center">
                    {{ item.displayName }}
                    <IconifyIcon icon="lucide:edit" class="ml-2" />
                  </div>
                </Button>
              </Col>
              <Col :span="4" class="flex items-center justify-center">
                <Switch v-model:checked="item.enable" />
              </Col>
            </Row>
          </div>
        </div>
      </TabPane>
      <TabPane
        tab="表单字段权限"
        key="fields"
        v-if="formType === BpmModelFormType.NORMAL"
      >
        <FieldsPermissionSetting
          v-model="fieldsPermissionConfig"
          title="字段权限"
        />
      </TabPane>
      <TabPane tab="监听器" key="listener" :force-render="true">
        <UserTaskListener
          ref="userTaskListenerRef"
          v-model="configForm"
          :form-field-options="formFieldOptions"
        />
      </TabPane>
    </Tabs>
  </Drawer>

  <ExpressionSelectModal @select="handleExpressionSelected" />
</template>
