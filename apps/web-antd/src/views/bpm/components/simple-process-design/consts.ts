import {
  BpmAutoApproveType,
  BpmCandidateStrategyEnum,
  BpmChildProcessMultiInstanceSourceTypeEnum,
  BpmChildProcessStartUserEmptyTypeEnum,
  BpmChildProcessStartUserTypeEnum,
  BpmDelayTimerTypeEnum,
  BpmNodeTypeEnum,
  BpmReturnApproveModeEnum,
  BpmSimpleModeConditionTypeEnum,
  BpmTaskOperationButtonTypeEnum,
  BpmTaskStatusEnum,
  BpmTriggerTypeEnum,
  BpmUserTaskApproveMethodEnum,
  BpmUserTaskApproveTypeEnum,
  BpmUserTaskAssignEmptyHandlerTypeEnum,
  BpmUserTaskRejectHandlerTypeEnum,
  BpmUserTaskTimeoutHandlerTypeEnum,
} from '@vben/constants';

interface DictDataType {
  label: string;
  value: number | string;
}

// 时间单位枚举
export enum TimeUnitType {
  /**
   * 分钟
   */
  MINUTE = 1,
  /**
   * 小时
   */
  HOUR = 2,
  /**
   * 天
   */
  DAY = 3,
}

/** HTTP 请求参数 */
export type HttpRequestParam = {
  key: string;
  type: number;
  value: string;
};

/** 监听器结构定义 */
export type ListenerHandler = {
  body?: HttpRequestParam[];
  enable: boolean;
  header?: HttpRequestParam[];
  path?: string;
};

/**
 * 条件规则结构定义
 */
export type ConditionRule = {
  leftSide: string | undefined;
  opCode: string;
  rightSide: string | undefined;
};

/**
 * 条件结构定义
 */
export type Condition = {
  and: boolean; // 条件规则的逻辑关系是否为且
  rules: ConditionRule[];
};

/**
 * 条件组结构定义
 */
export type ConditionGroup = {
  and: boolean; // 条件组的逻辑关系是否为且
  conditions: Condition[]; // 条件数组
};

/**
 * 条件节点设置结构定义，用于条件节点
 */
export type ConditionSetting = {
  conditionExpression?: string; // 条件表达式
  conditionGroups?: ConditionGroup; // 条件组
  conditionType?: BpmSimpleModeConditionTypeEnum; // 条件类型
  defaultFlow?: boolean; // 是否默认的条件
};

/**
 * 审批拒绝结构定义
 */
export type RejectHandler = {
  returnNodeId?: string; // 退回节点 Id
  type: BpmUserTaskRejectHandlerTypeEnum; // 审批拒绝类型
};

/**
 * 审批超时结构定义
 */
export type TimeoutHandler = {
  enable: boolean; // 是否开启超时处理
  jumpNodeId?: string; // 执行动作是自动跳转, 跳转的目标节点 Id
  maxRemindCount?: number; // 执行动作是自动提醒, 最大提醒次数
  timeDuration?: string; // 超时时间设置
  type?: number; // 超时执行的动作
};

/**
 * 审批人为空的结构定义
 */
export type AssignEmptyHandler = {
  type: BpmUserTaskAssignEmptyHandlerTypeEnum; // 审批人为空的处理类型
  userIds?: number[]; // 指定用户的编号数组
};

/**
 * 延迟设置
 */
export type DelaySetting = {
  delayTime: string; // 延迟时间表达式
  delayType: number; // 延迟类型
};

/**
 * 路由分支结构定义
 */
export type RouterSetting = {
  conditionExpression: string;
  conditionGroups: ConditionGroup;
  conditionType: BpmSimpleModeConditionTypeEnum;
  nodeId: string | undefined;
};

/**
 * 操作按钮权限结构定义
 */
export type ButtonSetting = {
  displayName: string;
  enable: boolean;
  id: BpmTaskOperationButtonTypeEnum;
};

/**
 * HTTP 请求触发器结构定义
 */
export type HttpRequestTriggerSetting = {
  body?: HttpRequestParam[]; // 请求体参数设置
  header?: HttpRequestParam[]; // 请求头参数设置
  response?: Record<string, string>[]; // 请求响应设置
  url: string; // 请求 URL
};

/**
 * 流程表单触发器配置结构定义
 */
export type FormTriggerSetting = {
  conditionExpression?: string; // 条件表达式
  conditionGroups?: ConditionGroup; // 条件组
  conditionType?: BpmSimpleModeConditionTypeEnum; // 条件类型
  deleteFields?: string[]; // 删除表单字段配置
  updateFormFields?: Record<string, any>; // 更新表单字段配置
};

/**
 * 触发器节点结构定义
 */
export type TriggerSetting = {
  formSettings?: FormTriggerSetting[];
  httpRequestSetting?: HttpRequestTriggerSetting;
  type: BpmTriggerTypeEnum;
};

export type IOParameter = {
  source: string;
  target: string;
};

export type StartUserSetting = {
  emptyType?: BpmChildProcessStartUserEmptyTypeEnum;
  formField?: string;
  type: BpmChildProcessStartUserTypeEnum;
};

export type TimeoutSetting = {
  enable: boolean;
  timeExpression?: string;
  type?: BpmDelayTimerTypeEnum;
};

export type MultiInstanceSetting = {
  approveRatio?: number;
  enable: boolean;
  sequential?: boolean;
  source?: string;
  sourceType?: BpmChildProcessMultiInstanceSourceTypeEnum;
};

/**
 * 子流程节点结构定义
 */
export type ChildProcessSetting = {
  async: boolean;
  calledProcessDefinitionKey: string;
  calledProcessDefinitionName: string;
  inVariables?: IOParameter[];
  multiInstanceSetting: MultiInstanceSetting;
  outVariables?: IOParameter[];
  skipStartUserNode: boolean;
  startUserSetting: StartUserSetting;
  timeoutSetting: TimeoutSetting;
};

/**
 *  节点结构定义
 */
export interface SimpleFlowNode {
  id: string;
  type: BpmNodeTypeEnum;
  name: string;
  showText?: string;
  childNode?: SimpleFlowNode; // 孩子节点
  conditionNodes?: SimpleFlowNode[]; // 条件节点
  approveType?: BpmUserTaskApproveTypeEnum; // 审批类型
  candidateStrategy?: number; // 候选人策略
  candidateParam?: string; // 候选人参数
  approveMethod?: BpmUserTaskApproveMethodEnum; // 多人审批方式
  approveRatio?: number; // 通过比例
  buttonsSetting?: any[]; // 审批按钮设置
  fieldsPermission?: Array<Record<string, any>>; // 表单权限
  timeoutHandler?: TimeoutHandler; // 审批任务超时处理
  rejectHandler?: RejectHandler; // 审批任务拒绝处理
  returnApproveMode?: BpmReturnApproveModeEnum; // 退回后的审批方式
  assignEmptyHandler?: AssignEmptyHandler; // 审批人为空的处理
  assignStartUserHandlerType?: number; // 审批节点的审批人与发起人相同时，对应的处理类型
  autoApprovalType?: number; // 自动去重类型，参见 BpmAutoApproveType 枚举；未设置时跟随流程设置
  taskCreateListener?: ListenerHandler; // 创建任务监听器
  taskAssignListener?: ListenerHandler; // 指派任务监听器
  taskCompleteListener?: ListenerHandler; // 完成任务监听器
  conditionSetting?: ConditionSetting; // 条件设置
  activityStatus?: BpmTaskStatusEnum; // 活动的状态，用于前端节点状态展示
  delaySetting?: DelaySetting; // 延迟设置
  routerGroups?: RouterSetting[]; // 路由分支
  defaultFlowId?: string;
  signEnable?: boolean; // 签名
  reasonRequire?: boolean; // 审批意见
  skipExpression?: string; // 跳过表达式
  triggerSetting?: TriggerSetting; // 触发器设置
  childProcessSetting?: ChildProcessSetting; // 子流程
}

export const DEFAULT_CONDITION_GROUP_VALUE = {
  and: true,
  conditions: [
    {
      and: true,
      rules: [
        {
          opCode: '==',
          leftSide: undefined,
          rightSide: '',
        },
      ],
    },
  ],
}; // 条件组默认值

export const NODE_DEFAULT_TEXT = new Map<number, string>();
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.USER_TASK_NODE, '请配置审批人');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.COPY_TASK_NODE, '请配置抄送人');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.CONDITION_NODE, '请设置条件');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.START_USER_NODE, '请设置发起人');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.DELAY_TIMER_NODE, '请设置延迟器');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.ROUTER_BRANCH_NODE, '请设置路由节点');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.TRIGGER_NODE, '请设置触发器');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.TRANSACTOR_NODE, '请设置办理人');
NODE_DEFAULT_TEXT.set(BpmNodeTypeEnum.CHILD_PROCESS_NODE, '请设置子流程');

export const NODE_DEFAULT_NAME = new Map<number, string>();
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.USER_TASK_NODE, '审批人');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.COPY_TASK_NODE, '抄送人');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.CONDITION_NODE, '条件');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.START_USER_NODE, '发起人');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.DELAY_TIMER_NODE, '延迟器');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.ROUTER_BRANCH_NODE, '路由分支');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.TRIGGER_NODE, '触发器');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.TRANSACTOR_NODE, '办理人');
NODE_DEFAULT_NAME.set(BpmNodeTypeEnum.CHILD_PROCESS_NODE, '子流程');

export const CANDIDATE_STRATEGY: DictDataType[] = [
  { label: '指定成员', value: BpmCandidateStrategyEnum.USER },
  { label: '指定角色', value: BpmCandidateStrategyEnum.ROLE },
  { label: '指定岗位', value: BpmCandidateStrategyEnum.POST },
  { label: '部门成员', value: BpmCandidateStrategyEnum.DEPT_MEMBER },
  { label: '部门负责人', value: BpmCandidateStrategyEnum.DEPT_LEADER },
  {
    label: '连续多级部门负责人',
    value: BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER,
  },
  { label: '发起人自选', value: BpmCandidateStrategyEnum.START_USER_SELECT },
  { label: '审批人自选', value: BpmCandidateStrategyEnum.APPROVE_USER_SELECT },
  { label: '发起人本人', value: BpmCandidateStrategyEnum.START_USER },
  {
    label: '发起人部门负责人',
    value: BpmCandidateStrategyEnum.START_USER_DEPT_LEADER,
  },
  {
    label: '发起人连续部门负责人',
    value: BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER,
  },
  { label: '用户组', value: BpmCandidateStrategyEnum.USER_GROUP },
  { label: '表单内用户字段', value: BpmCandidateStrategyEnum.FORM_USER },
  {
    label: '表单内部门负责人',
    value: BpmCandidateStrategyEnum.FORM_DEPT_LEADER,
  },
  { label: '流程表达式', value: BpmCandidateStrategyEnum.EXPRESSION },
]; // 候选人策略。暂时不从字典中取。 后续可能调整。控制显示顺序
export const APPROVE_TYPE: DictDataType[] = [
  { label: '人工审批', value: BpmUserTaskApproveTypeEnum.USER },
  { label: '自动通过', value: BpmUserTaskApproveTypeEnum.AUTO_APPROVE },
  { label: '自动拒绝', value: BpmUserTaskApproveTypeEnum.AUTO_REJECT },
]; // 审批节点 的审批类型

export const APPROVE_METHODS: DictDataType[] = [
  {
    label: '按顺序依次审批',
    value: BpmUserTaskApproveMethodEnum.SEQUENTIAL_APPROVE,
  },
  {
    label: '会签（可同时审批，至少 % 人必须审批通过）',
    value: BpmUserTaskApproveMethodEnum.APPROVE_BY_RATIO,
  },
  {
    label: '或签(可同时审批，有一人通过即可)',
    value: BpmUserTaskApproveMethodEnum.ANY_APPROVE,
  },
  {
    label: '随机挑选一人审批',
    value: BpmUserTaskApproveMethodEnum.RANDOM_SELECT_ONE_APPROVE,
  },
];

export const CONDITION_CONFIG_TYPES: DictDataType[] = [
  { label: '条件规则', value: BpmSimpleModeConditionTypeEnum.RULE },
  { label: '条件表达式', value: BpmSimpleModeConditionTypeEnum.EXPRESSION },
];

export const TIME_UNIT_TYPES: DictDataType[] = [
  { label: '分钟', value: TimeUnitType.MINUTE },
  { label: '小时', value: TimeUnitType.HOUR },
  { label: '天', value: TimeUnitType.DAY },
]; // 时间单位类型
export const TIMEOUT_HANDLER_TYPES: DictDataType[] = [
  { label: '自动提醒', value: 1 },
  { label: '自动同意', value: 2 },
  { label: '自动拒绝', value: 3 },
]; // 超时处理执行动作类型
export const SIMPLE_TIMEOUT_HANDLER_TYPES: DictDataType[] = [
  ...TIMEOUT_HANDLER_TYPES,
  { label: '自动跳转', value: BpmUserTaskTimeoutHandlerTypeEnum.AUTO_JUMP },
]; // 仿钉钉设计器的超时处理执行动作类型，比 BPMN 设计器多了【自动跳转】
export const REJECT_HANDLER_TYPES: DictDataType[] = [
  { label: '终止流程', value: BpmUserTaskRejectHandlerTypeEnum.FINISH_PROCESS },
  {
    label: '驳回到指定节点',
    value: BpmUserTaskRejectHandlerTypeEnum.RETURN_USER_TASK,
  },
  // { label: '结束任务', value: BpmUserTaskRejectHandlerTypeEnum.FINISH_TASK }
];
export const RETURN_APPROVE_MODES: DictDataType[] = [
  { label: '重新依次审批', value: BpmReturnApproveModeEnum.RESTART },
  { label: '从当前节点审批', value: BpmReturnApproveModeEnum.RESUME_SOURCE },
];
export const ASSIGN_EMPTY_HANDLER_TYPES: DictDataType[] = [
  { label: '自动通过', value: 1 },
  { label: '自动拒绝', value: 2 },
  { label: '指定成员审批', value: 3 },
  { label: '转交给流程管理员', value: 4 },
];
export const ASSIGN_START_USER_HANDLER_TYPES: DictDataType[] = [
  { label: '由发起人对自己审批', value: 1 },
  { label: '自动跳过', value: 2 },
  { label: '转交给部门负责人审批', value: 3 },
];

export const AUTO_APPROVAL_TYPES: DictDataType[] = [
  { label: '不自动通过', value: BpmAutoApproveType.NONE },
  {
    label: '仅审批一次，后续重复的审批节点均自动通过',
    value: BpmAutoApproveType.APPROVE_ALL,
  },
  {
    label: '仅针对连续审批的节点自动通过',
    value: BpmAutoApproveType.APPROVE_SEQUENT,
  },
]; // 流程的自动去重选项

export const NODE_AUTO_APPROVAL_TYPES: DictDataType[] = [
  { label: '跟随流程设置', value: '' },
  ...AUTO_APPROVAL_TYPES,
]; // 审批节点的自动去重选项，空字符串表示跟随流程设置

export const COMPARISON_OPERATORS: DictDataType[] = [
  {
    value: '==',
    label: '等于',
  },
  {
    value: '!=',
    label: '不等于',
  },
  {
    value: '>',
    label: '大于',
  },
  {
    value: '>=',
    label: '大于等于',
  },
  {
    value: '<',
    label: '小于',
  },
  {
    value: '<=',
    label: '小于等于',
  },
  {
    value: 'contain',
    label: '包含',
  },
  {
    value: '!contain',
    label: '不包含',
  },
]; // 比较运算符
export const OPERATION_BUTTON_NAME = new Map<number, string>(); // 审批操作按钮名称
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.APPROVE, '通过');
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.REJECT, '拒绝');
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.TRANSFER, '转办');
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.DELEGATE, '委派');
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.ADD_SIGN, '加签');
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.RETURN, '退回');
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.COPY, '抄送');

export const DEFAULT_BUTTON_SETTING: ButtonSetting[] = [
  {
    id: BpmTaskOperationButtonTypeEnum.APPROVE,
    displayName: '通过',
    enable: true,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.REJECT,
    displayName: '拒绝',
    enable: true,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.TRANSFER,
    displayName: '转办',
    enable: true,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.DELEGATE,
    displayName: '委派',
    enable: true,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.ADD_SIGN,
    displayName: '加签',
    enable: true,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.RETURN,
    displayName: '退回',
    enable: true,
  },
]; // 默认的按钮权限设置

export const TRANSACTOR_DEFAULT_BUTTON_SETTING: ButtonSetting[] = [
  {
    id: BpmTaskOperationButtonTypeEnum.APPROVE,
    displayName: '办理',
    enable: true,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.REJECT,
    displayName: '拒绝',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.TRANSFER,
    displayName: '转办',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.DELEGATE,
    displayName: '委派',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.ADD_SIGN,
    displayName: '加签',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.RETURN,
    displayName: '退回',
    enable: false,
  },
]; // 办理人默认的按钮权限设置

export const START_USER_BUTTON_SETTING: ButtonSetting[] = [
  {
    id: BpmTaskOperationButtonTypeEnum.APPROVE,
    displayName: '提交',
    enable: true,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.REJECT,
    displayName: '拒绝',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.TRANSFER,
    displayName: '转办',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.DELEGATE,
    displayName: '委派',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.ADD_SIGN,
    displayName: '加签',
    enable: false,
  },
  {
    id: BpmTaskOperationButtonTypeEnum.RETURN,
    displayName: '退回',
    enable: false,
  },
]; // 发起人的按钮权限。暂时定死，不可以编辑

export const MULTI_LEVEL_DEPT: DictDataType[] = [
  { label: '第 1 级部门', value: 1 },
  { label: '第 2 级部门', value: 2 },
  { label: '第 3 级部门', value: 3 },
  { label: '第 4 级部门', value: 4 },
  { label: '第 5 级部门', value: 5 },
  { label: '第 6 级部门', value: 6 },
  { label: '第 7 级部门', value: 7 },
  { label: '第 8 级部门', value: 8 },
  { label: '第 9 级部门', value: 9 },
  { label: '第 10 级部门', value: 10 },
  { label: '第 11 级部门', value: 11 },
  { label: '第 12 级部门', value: 12 },
  { label: '第 13 级部门', value: 13 },
  { label: '第 14 级部门', value: 14 },
  { label: '第 15 级部门', value: 15 },
];

export const DELAY_TYPE = [
  { label: '固定时长', value: BpmDelayTimerTypeEnum.FIXED_TIME_DURATION },
  { label: '固定日期', value: BpmDelayTimerTypeEnum.FIXED_DATE_TIME },
];

export const BPM_HTTP_REQUEST_PARAM_TYPES = [
  {
    value: 1,
    label: '固定值',
  },
  {
    value: 2,
    label: '表单',
  },
];

export const TRIGGER_TYPES: DictDataType[] = [
  { label: '发送 HTTP 请求', value: BpmTriggerTypeEnum.HTTP_REQUEST },
  { label: '接收 HTTP 回调', value: BpmTriggerTypeEnum.HTTP_CALLBACK },
  { label: '修改表单数据', value: BpmTriggerTypeEnum.FORM_UPDATE },
  { label: '删除表单数据', value: BpmTriggerTypeEnum.FORM_DELETE },
];

export const CHILD_PROCESS_START_USER_TYPE = [
  {
    label: '同主流程发起人',
    value: BpmChildProcessStartUserTypeEnum.MAIN_PROCESS_START_USER,
  },
  { label: '从表单中获取', value: BpmChildProcessStartUserTypeEnum.FROM_FORM },
];

export const CHILD_PROCESS_START_USER_EMPTY_TYPE = [
  {
    label: '同主流程发起人',
    value: BpmChildProcessStartUserEmptyTypeEnum.MAIN_PROCESS_START_USER,
  },
  {
    label: '子流程管理员',
    value: BpmChildProcessStartUserEmptyTypeEnum.CHILD_PROCESS_ADMIN,
  },
  {
    label: '主流程管理员',
    value: BpmChildProcessStartUserEmptyTypeEnum.MAIN_PROCESS_ADMIN,
  },
];

export const CHILD_PROCESS_MULTI_INSTANCE_SOURCE_TYPE = [
  {
    label: '固定数量',
    value: BpmChildProcessMultiInstanceSourceTypeEnum.FIXED_QUANTITY,
  },
  {
    label: '数字表单',
    value: BpmChildProcessMultiInstanceSourceTypeEnum.NUMBER_FORM,
  },
  {
    label: '多选表单',
    value: BpmChildProcessMultiInstanceSourceTypeEnum.MULTIPLE_FORM,
  },
];
