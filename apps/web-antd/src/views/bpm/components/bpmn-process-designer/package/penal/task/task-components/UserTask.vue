<script lang="ts" setup>
import type { BpmProcessExpressionRespVO } from '#/api/bpm/process-expression';
import type { BpmUserGroupRespVO } from '#/api/bpm/user-group';
import type { PostSimpleRespVO } from '#/api/system/post';
import type { RoleRespVO } from '#/api/system/role';
import type { UserSimpleRespVO } from '#/api/system/user';

import {
  computed,
  h,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  toRaw,
  watch,
} from 'vue';

import { useVbenModal } from '@vben/common-ui';
import {
  BpmCandidateStrategyEnum,
  BpmFieldPermissionType,
} from '@vben/constants';
import { SelectOutlined } from '@vben/icons';
import { handleTree } from '@vben/utils';

import {
  Button,
  Form,
  FormItem,
  Select,
  SelectOption,
  Textarea,
  TreeSelect,
} from 'ant-design-vue';

import { getSimpleUserGroupList } from '#/api/bpm/user-group';
import { getSimpleDeptList } from '#/api/system/dept';
import { getSimplePostList } from '#/api/system/post';
import { getSimpleRoleList } from '#/api/system/role';
import { getSimpleUserList } from '#/api/system/user';
import { buildStatusOptions } from '#/utils/format';
import {
  CANDIDATE_STRATEGY,
  MULTI_LEVEL_DEPT,
} from '#/views/bpm/components/simple-process-design/consts';
import { useFormFieldsPermission } from '#/views/bpm/components/simple-process-design/helpers';
import { ProcessExpressionSelectModal } from '#/views/bpm/process-expression/components';

defineOptions({ name: 'UserTask' });
const props = defineProps({
  id: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: '',
  },
});
const prefix = inject('prefix');
const userTaskForm = ref<{
  candidateParam: (number | string)[];
  candidateStrategy?: BpmCandidateStrategyEnum;
  skipExpression: string;
}>({
  candidateStrategy: undefined, // 分配规则
  candidateParam: [], // 分配选项
  skipExpression: '', // 跳过表达式
});
const bpmnElement = ref<any>();

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as Record<string, any>)?.bpmnInstances;
}

const roleOptions = ref<RoleRespVO[]>([]);
const deptTreeOptions = ref<any>();
const postOptions = ref<(PostSimpleRespVO & { disabled: boolean })[]>([]);
const userOptions = ref<UserSimpleRespVO[]>([]);
const userGroupOptions = ref<(BpmUserGroupRespVO & { disabled: boolean })[]>(
  [],
); // 用户组列表

const { formFieldOptions } = useFormFieldsPermission(
  BpmFieldPermissionType.READ,
);

const defaultProps = {
  children: 'children',
  label: 'name',
  value: 'id',
}; // 定义 TreeSelect 的默认属性映射
const userFieldOnFormOptions = computed(() => {
  return formFieldOptions.filter((item) => item.type === 'UserSelect');
}); // 表单内用户字段选项, 必须是必填和用户选择器
const deptFieldOnFormOptions = computed(() => {
  return formFieldOptions.filter((item) => item.type === 'DeptSelect');
}); // 表单内部门字段选项, 必须是必填和部门选择器

const deptLevel = ref(1);
const deptLevelLabel = computed(() => {
  let label = '部门负责人来源';
  if (
    userTaskForm.value.candidateStrategy ===
    BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
  ) {
    label = `${label}(指定部门向上)`;
  } else if (
    userTaskForm.value.candidateStrategy ===
    BpmCandidateStrategyEnum.FORM_DEPT_LEADER
  ) {
    label = `${label}(表单内部门向上)`;
  } else {
    label = `${label}(发起人部门向上)`;
  }
  return label;
});

/** 加载用户任务配置 */
function resetTaskForm() {
  const businessObject = bpmnElement.value.businessObject;
  if (!businessObject) {
    return;
  }

  const extensionElements =
    businessObject?.extensionElements ??
    bpmnInstances().moddle.create('bpmn:ExtensionElements', { values: [] });
  userTaskForm.value.candidateStrategy = extensionElements.values?.find(
    (ex: any) => ex.$type === `${prefix}:CandidateStrategy`,
  )?.value;
  const candidateParamStr = extensionElements.values?.find(
    (ex: any) => ex.$type === `${prefix}:CandidateParam`,
  )?.value;
  if (candidateParamStr && candidateParamStr.length > 0) {
    if (
      userTaskForm.value.candidateStrategy ===
      BpmCandidateStrategyEnum.EXPRESSION
    ) {
      // 特殊：流程表达式，只有一个 input 输入框
      userTaskForm.value.candidateParam = [candidateParamStr];
    } else if (
      userTaskForm.value.candidateStrategy ===
      BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
    ) {
      // 特殊：多级不部门负责人，需要通过'|'分割
      userTaskForm.value.candidateParam = candidateParamStr
        .split('|')[0]
        .split(',')
        .map((item: any) => {
          // 如果数字超出了最大安全整数范围，则将其作为字符串处理
          const num = Number(item);
          return num >= Number.MAX_SAFE_INTEGER ||
            num <= -Number.MAX_SAFE_INTEGER
            ? item
            : num;
        });
      deptLevel.value = +candidateParamStr.split('|')[1];
    } else if (
      userTaskForm.value.candidateStrategy ===
        BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
      userTaskForm.value.candidateStrategy ===
        BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER
    ) {
      // @ts-expect-error 发起人部门负责人类策略在 candidateParam 存部门层级数字，updateElementTask 按非数组原样写回
      userTaskForm.value.candidateParam = +candidateParamStr;
      deptLevel.value = +candidateParamStr;
    } else if (
      userTaskForm.value.candidateStrategy ===
      BpmCandidateStrategyEnum.FORM_DEPT_LEADER
    ) {
      userTaskForm.value.candidateParam = candidateParamStr.split('|')[0];
      deptLevel.value = +candidateParamStr.split('|')[1];
    } else {
      userTaskForm.value.candidateParam = candidateParamStr
        .split(',')
        .map((item: any) => {
          // 如果数字超出了最大安全整数范围，则将其作为字符串处理
          const num = Number(item);
          return num >= Number.MAX_SAFE_INTEGER ||
            num <= -Number.MAX_SAFE_INTEGER
            ? item
            : num;
        });
    }
  } else {
    userTaskForm.value.candidateParam = [];
  }

  // 跳过表达式
  userTaskForm.value.skipExpression =
    businessObject.skipExpression === undefined
      ? ''
      : businessObject.skipExpression;

  // 改用通过extensionElements来存储数据

  // if (businessObject.candidateStrategy !== undefined) {
  //   userTaskForm.value.candidateStrategy = parseInt(
  //     businessObject.candidateStrategy,
  //   ) as any;
  // } else {
  //   userTaskForm.value.candidateStrategy = undefined;
  // }
  // if (
  //   businessObject.candidateParam &&
  //   businessObject.candidateParam.length > 0
  // ) {
  //   if (userTaskForm.value.candidateStrategy === 60) {
  //     // 特殊：流程表达式，只有一个 input 输入框
  //     userTaskForm.value.candidateParam = [businessObject.candidateParam];
  //   } else {
  //     userTaskForm.value.candidateParam = businessObject.candidateParam
  //       .split(',')
  //       .map((item) => item);
  //   }
  // } else {
  //   userTaskForm.value.candidateParam = [];
  // }
}

/** 更新 candidateStrategy 字段时，需要清空 candidateParam，并触发 bpmn 图更新 */
function changeCandidateStrategy() {
  userTaskForm.value.candidateParam = [];
  deptLevel.value = 1;
  // 注释 by 芋艿：这个交互很多用户反馈费解，https://t.zsxq.com/xNmas 所以暂时屏蔽
  // if (userTaskForm.value.candidateStrategy === BpmCandidateStrategyEnum.FORM_USER) {
  //   // 特殊处理表单内用户字段，当只有发起人选项时应选中发起人
  //   if (!userFieldOnFormOptions.value || userFieldOnFormOptions.value.length <= 1) {
  //     userTaskForm.value.candidateStrategy = BpmCandidateStrategyEnum.START_USER
  //   }
  // }
  updateElementTask();
}

/** 选中某个 options 时候，更新 bpmn 图  */
function updateElementTask() {
  let candidateParam = Array.isArray(userTaskForm.value.candidateParam)
    ? userTaskForm.value.candidateParam.join(',')
    : userTaskForm.value.candidateParam;

  // 特殊处理多级部门情况
  if (
    userTaskForm.value.candidateStrategy ===
      BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER ||
    userTaskForm.value.candidateStrategy ===
      BpmCandidateStrategyEnum.FORM_DEPT_LEADER
  ) {
    candidateParam += `|${deptLevel.value}`;
  }
  // 特殊处理发起人部门负责人、发起人连续部门负责人
  if (
    userTaskForm.value.candidateStrategy ===
      BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
    userTaskForm.value.candidateStrategy ===
      BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER
  ) {
    candidateParam = `${deptLevel.value}`;
  }

  // 重新读取其它扩展配置，避免覆盖其它面板的修改
  const otherExtensions =
    bpmnElement.value.businessObject?.extensionElements?.values?.filter(
      (ex: any) =>
        ex.$type !== `${prefix}:CandidateStrategy` &&
        ex.$type !== `${prefix}:CandidateParam`,
    ) ?? [];
  const extensions = bpmnInstances().moddle.create('bpmn:ExtensionElements', {
    values: [
      ...otherExtensions,
      bpmnInstances().moddle.create(`${prefix}:CandidateStrategy`, {
        value: userTaskForm.value.candidateStrategy,
      }),
      bpmnInstances().moddle.create(`${prefix}:CandidateParam`, {
        value: candidateParam,
      }),
    ],
  });
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
    extensionElements: extensions,
  });

  // 改用通过extensionElements来存储数据
  // return;
  // bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
  //   candidateStrategy: userTaskForm.value.candidateStrategy,
  //   candidateParam: userTaskForm.value.candidateParam.join(','),
  // });
}

/** 更新跳过表达式 */
function updateSkipExpression() {
  if (
    userTaskForm.value.skipExpression &&
    userTaskForm.value.skipExpression !== ''
  ) {
    bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
      skipExpression: userTaskForm.value.skipExpression,
    });
  } else {
    bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
      skipExpression: null,
    });
  }
}

// 打开监听器弹窗
const [ProcessExpressionSelectModalComp, ProcessExpressionSelectModalApi] =
  useVbenModal({
    connectedComponent: ProcessExpressionSelectModal,
    destroyOnClose: true,
  });

/** 打开流程表达式选择弹窗 */
async function openProcessExpressionDialog() {
  ProcessExpressionSelectModalApi.open();
}

/** 选择流程表达式 */
function selectProcessExpression(expression: BpmProcessExpressionRespVO) {
  userTaskForm.value.candidateParam = [expression.expression];
  updateElementTask();
}

/** 切换表单内用户字段 */
function handleFormUserChange(e: any) {
  if (e === 'PROCESS_START_USER_ID') {
    userTaskForm.value.candidateParam = [];
    userTaskForm.value.candidateStrategy = BpmCandidateStrategyEnum.START_USER;
  }
  updateElementTask();
}

watch(
  () => props.id,
  () => {
    bpmnElement.value = bpmnInstances().bpmnElement;
    nextTick(() => {
      resetTaskForm();
    });
  },
  { immediate: true },
);

/** 初始化 */
onMounted(async () => {
  // 获得角色列表
  roleOptions.value = await getSimpleRoleList();
  // 获得部门列表
  const deptOptions = await getSimpleDeptList();
  deptTreeOptions.value = handleTree(deptOptions, 'id');
  // 获得岗位列表
  postOptions.value = buildStatusOptions(await getSimplePostList());
  // 获得用户列表
  userOptions.value = await getSimpleUserList();
  // 获得用户组列表
  userGroupOptions.value = buildStatusOptions(await getSimpleUserGroupList());
});

/** 卸载 */
onBeforeUnmount(() => {
  bpmnElement.value = null;
});
</script>

<template>
  <Form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
    <FormItem label="规则类型" name="candidateStrategy">
      <Select
        v-model:value="userTaskForm.candidateStrategy"
        allow-clear
        style="width: 100%"
        @change="changeCandidateStrategy"
      >
        <SelectOption
          v-for="(dict, index) in CANDIDATE_STRATEGY"
          :key="index"
          :value="dict.value"
        >
          {{ dict.label }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.ROLE"
      label="指定角色"
      name="candidateParam"
    >
      <Select
        v-model:value="userTaskForm.candidateParam"
        allow-clear
        mode="multiple"
        style="width: 100%"
        @change="updateElementTask"
      >
        <SelectOption
          v-for="item in roleOptions"
          :key="item.id"
          :value="item.id"
        >
          {{ item.name }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="
        userTaskForm.candidateStrategy ===
          BpmCandidateStrategyEnum.DEPT_MEMBER ||
        userTaskForm.candidateStrategy ===
          BpmCandidateStrategyEnum.DEPT_LEADER ||
        userTaskForm.candidateStrategy ===
          BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
      "
      label="指定部门"
      name="candidateParam"
    >
      <TreeSelect
        v-model:value="userTaskForm.candidateParam"
        :tree-data="deptTreeOptions"
        :field-names="defaultProps"
        placeholder="加载中，请稍后"
        multiple
        tree-checkable
        @change="updateElementTask"
      />
    </FormItem>
    <FormItem
      v-if="userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.POST"
      label="指定岗位"
      name="candidateParam"
    >
      <Select
        v-model:value="userTaskForm.candidateParam"
        allow-clear
        mode="multiple"
        style="width: 100%"
        @change="updateElementTask"
      >
        <SelectOption
          v-for="item in postOptions"
          :key="item.id"
          :disabled="item.disabled"
          :value="item.id"
        >
          {{ item.name }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.USER"
      label="指定用户"
      name="candidateParam"
    >
      <Select
        v-model:value="userTaskForm.candidateParam"
        allow-clear
        mode="multiple"
        style="width: 100%"
        @change="updateElementTask"
      >
        <SelectOption
          v-for="item in userOptions"
          :key="item.id"
          :value="item.id"
        >
          {{ item.nickname }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="
        userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.USER_GROUP
      "
      label="指定用户组"
      name="candidateParam"
    >
      <Select
        v-model:value="userTaskForm.candidateParam"
        allow-clear
        mode="multiple"
        style="width: 100%"
        @change="updateElementTask"
      >
        <SelectOption
          v-for="item in userGroupOptions"
          :key="item.id"
          :value="item.id"
          :disabled="item.disabled"
        >
          {{ item.name }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="
        userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.FORM_USER
      "
      label="表单内用户字段"
      name="formUser"
    >
      <Select
        v-model:value="userTaskForm.candidateParam"
        allow-clear
        style="width: 100%"
        @change="handleFormUserChange"
      >
        <SelectOption
          v-for="(item, idx) in userFieldOnFormOptions"
          :key="idx"
          :value="item.field"
          :disabled="!item.required"
        >
          {{ item.title }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="
        userTaskForm.candidateStrategy ===
        BpmCandidateStrategyEnum.FORM_DEPT_LEADER
      "
      label="表单内部门字段"
      name="formDept"
    >
      <Select
        v-model:value="userTaskForm.candidateParam"
        allow-clear
        style="width: 100%"
        @change="updateElementTask"
      >
        <SelectOption
          v-for="(item, idx) in deptFieldOnFormOptions"
          :key="idx"
          :value="item.field"
          :disabled="!item.required"
        >
          {{ item.title }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="
        userTaskForm.candidateStrategy ===
          BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER ||
        userTaskForm.candidateStrategy ===
          BpmCandidateStrategyEnum.START_USER_DEPT_LEADER ||
        userTaskForm.candidateStrategy ===
          BpmCandidateStrategyEnum.START_USER_MULTI_LEVEL_DEPT_LEADER ||
        userTaskForm.candidateStrategy ===
          BpmCandidateStrategyEnum.FORM_DEPT_LEADER
      "
      :label="deptLevelLabel!"
      name="deptLevel"
    >
      <Select v-model:value="deptLevel" allow-clear @change="updateElementTask">
        <SelectOption
          v-for="(item, index) in MULTI_LEVEL_DEPT"
          :key="index"
          :value="item.value"
        >
          {{ item.label }}
        </SelectOption>
      </Select>
    </FormItem>
    <FormItem
      v-if="
        userTaskForm.candidateStrategy === BpmCandidateStrategyEnum.EXPRESSION
      "
      label="流程表达式"
      name="candidateParam"
    >
      <Textarea
        v-model:value="userTaskForm.candidateParam[0]"
        allow-clear
        style="width: 100%"
        @change="updateElementTask"
      />
      <div class="mt-2 flex w-full items-center justify-center">
        <Button
          class="flex flex-1 items-center justify-center"
          type="primary"
          size="small"
          :icon="h(SelectOutlined)"
          @click="openProcessExpressionDialog"
        >
          选择表达式
        </Button>
      </div>
      <!-- 选择弹窗 -->
      <ProcessExpressionSelectModalComp @select="selectProcessExpression" />
    </FormItem>

    <FormItem label="跳过表达式" name="skipExpression">
      <Textarea
        v-model:value="userTaskForm.skipExpression"
        allow-clear
        style="width: 100%"
        @change="updateSkipExpression"
      />
    </FormItem>
  </Form>
</template>
