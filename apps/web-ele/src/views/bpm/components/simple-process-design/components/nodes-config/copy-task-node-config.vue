<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus';

import type { Ref } from 'vue';

import type { SimpleFlowNode } from '../../consts';
import type { CopyTaskFormType } from '../../helpers';

import { computed, onMounted, reactive, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import {
  BpmCandidateStrategyEnum,
  BpmFieldPermissionType,
  BpmModelFormType,
  BpmNodeTypeEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import {
  ElCol,
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElRadio,
  ElRadioGroup,
  ElRow,
  ElSelect,
  ElTabPane,
  ElTabs,
  ElTreeSelect,
} from 'element-plus';

import { CANDIDATE_STRATEGY, MULTI_LEVEL_DEPT } from '../../consts';
import {
  useFormFieldsPermission,
  useNodeForm,
  useNodeName,
  useWatchNode,
} from '../../helpers';
import FieldsPermissionSetting from './modules/fields-permission-setting.vue';

defineOptions({ name: 'CopyTaskNodeConfig' });

const props = defineProps<{
  flowNode: SimpleFlowNode;
}>();

const deptLevelLabel = computed(() => {
  let label = '部门负责人来源';
  label =
    configForm.value.candidateStrategy ===
    BpmCandidateStrategyEnum.MULTI_LEVEL_DEPT_LEADER
      ? `${label}(指定部门向上)`
      : `${label}(发起人部门向上)`;
  return label;
});

// 定义 TreeSelect 的默认属性映射
const defaultProps = {
  children: 'children',
  label: 'name',
  value: 'id',
};

// 抽屉配置
const [Drawer, drawerApi] = useVbenDrawer({
  header: true,
  closable: true,
  title: '',
  onConfirm() {
    saveConfig();
  },
});

// 当前节点
const currentNode = useWatchNode(props);

// 节点名称
// @ts-expect-error inputRef 只由模板 ref="inputRef" 绑定，供 useNodeName 显示输入框后聚焦；vue-tsc 不把字符串 ref 计为读取
const { nodeName, showInput, clickIcon, changeNodeName, inputRef } =
  useNodeName(BpmNodeTypeEnum.COPY_TASK_NODE);

// 激活的 Tab 标签页
const activeTabName = ref('user');

// 表单字段权限配置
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

// 抄送人表单配置
const formRef = ref<FormInstance>(); // 表单 Ref

// 表单校验规则
const formRules: FormRules = reactive({
  candidateStrategy: [
    { required: true, message: '抄送人设置不能为空', trigger: 'change' },
  ],
  userIds: [{ required: true, message: '用户不能为空', trigger: 'change' }],
  roleIds: [{ required: true, message: '角色不能为空', trigger: 'change' }],
  deptIds: [{ required: true, message: '部门不能为空', trigger: 'change' }],
  userGroups: [
    { required: true, message: '用户组不能为空', trigger: 'change' },
  ],
  postIds: [{ required: true, message: '岗位不能为空', trigger: 'change' }],
  formUser: [
    { required: true, message: '表单内用户字段不能为空', trigger: 'change' },
  ],
  formDept: [
    { required: true, message: '表单内部门字段不能为空', trigger: 'change' },
  ],
  expression: [
    { required: true, message: '流程表达式不能为空', trigger: 'blur' },
  ],
});

const {
  configForm: tempConfigForm,
  roleOptions,
  postOptions,
  userOptions,
  userGroupOptions,
  deptTreeOptions,
  getShowText,
  handleCandidateParam,
  parseCandidateParam,
} = useNodeForm(BpmNodeTypeEnum.COPY_TASK_NODE);

const configForm = tempConfigForm as Ref<CopyTaskFormType>;
// 抄送人策略，去掉发起人自选、发起人自审
const copyUserStrategies = computed(() =>
  CANDIDATE_STRATEGY.filter(
    (item) => item.value !== BpmCandidateStrategyEnum.START_USER,
  ),
);

/** 改变抄送人设置策略 */
function changeCandidateStrategy() {
  configForm.value.userIds = [];
  configForm.value.deptIds = [];
  configForm.value.roleIds = [];
  configForm.value.postIds = [];
  configForm.value.userGroups = [];
  configForm.value.deptLevel = 1;
  configForm.value.formUser = '';
  configForm.value.formDept = '';
}

/** 保存配置 */
async function saveConfig() {
  activeTabName.value = 'user';
  if (!formRef.value) {
    return false;
  }
  const valid = await formRef.value.validate();
  if (!valid) {
    return false;
  }
  const showText = getShowText();
  if (!showText) {
    return false;
  }
  currentNode.value.name = nodeName.value!;
  currentNode.value.candidateParam = handleCandidateParam();
  currentNode.value.candidateStrategy = configForm.value.candidateStrategy;
  currentNode.value.showText = showText;
  currentNode.value.fieldsPermission = getFieldsPermission();
  drawerApi.close();
  return true;
}

/** 显示抄送节点配置， 由父组件传过来 */
function showCopyTaskNodeConfig(node: SimpleFlowNode) {
  nodeName.value = node.name;
  // 抄送人设置
  configForm.value.candidateStrategy = node.candidateStrategy!;
  parseCandidateParam(node.candidateStrategy!, node?.candidateParam);
  // 表单字段权限
  getNodeConfigFormFields(node.fieldsPermission);

  drawerApi.open();
}

/** 初始化 */
onMounted(() => {
  // 可以在这里进行初始化操作
});

defineExpose({ showCopyTaskNodeConfig });
</script>
<template>
  <Drawer class="w-2/5">
    <template #title>
      <div class="config-header">
        <ElInput
          v-if="showInput"
          ref="inputRef"
          type="text"
          class="focus:border-blue-500 focus:shadow-[0_0_0_2px_rgba(24,144,255,0.2)] focus:outline-none"
          @blur="changeNodeName()"
          @keyup.enter="changeNodeName()"
          v-model="nodeName"
          :placeholder="nodeName"
        />
        <div v-else class="node-name">
          {{ nodeName }}
          <IconifyIcon class="ml-1" icon="lucide:edit-3" @click="clickIcon()" />
        </div>
      </div>
    </template>
    <ElTabs v-model="activeTabName">
      <ElTabPane label="抄送人" name="user">
        <div>
          <ElForm
            ref="formRef"
            :model="configForm"
            label-position="top"
            :rules="formRules"
          >
            <ElFormItem label="抄送人设置" prop="candidateStrategy">
              <ElRadioGroup
                v-model="configForm.candidateStrategy"
                @change="changeCandidateStrategy"
              >
                <ElRow :gutter="8">
                  <ElCol
                    v-for="(dict, index) in copyUserStrategies"
                    :key="index"
                    :span="8"
                  >
                    <ElRadio :value="dict.value">
                      {{ dict.label }}
                    </ElRadio>
                  </ElCol>
                </ElRow>
              </ElRadioGroup>
            </ElFormItem>

            <ElFormItem
              v-if="
                configForm.candidateStrategy === BpmCandidateStrategyEnum.ROLE
              "
              label="指定角色"
              name="roleIds"
            >
              <ElSelect v-model="configForm.roleIds" clearable multiple>
                <ElOption
                  v-for="item in roleOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id!"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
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
              <ElTreeSelect
                v-model="configForm.deptIds"
                :data="deptTreeOptions"
                node-key="id"
                :props="defaultProps"
                empty-text="加载中，请稍候"
                multiple
                :check-strictly="true"
                clearable
                :show-checkbox="true"
              />
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy === BpmCandidateStrategyEnum.POST
              "
              label="指定岗位"
              name="postIds"
            >
              <ElSelect v-model="configForm.postIds" clearable multiple>
                <ElOption
                  v-for="item in postOptions"
                  :key="item.id"
                  :disabled="item.disabled"
                  :label="item.name"
                  :value="item.id!"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy === BpmCandidateStrategyEnum.USER
              "
              label="指定用户"
              name="userIds"
            >
              <ElSelect v-model="configForm.userIds" clearable multiple>
                <ElOption
                  v-for="item in userOptions"
                  :key="item.id"
                  :label="item.nickname"
                  :value="item.id!"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.USER_GROUP
              "
              label="指定用户组"
              name="userGroups"
            >
              <ElSelect v-model="configForm.userGroups" clearable multiple>
                <ElOption
                  v-for="item in userGroupOptions"
                  :key="item.id"
                  :label="item.name"
                  :value="item.id"
                  :disabled="item.disabled"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.FORM_USER
              "
              label="表单内用户字段"
              name="formUser"
            >
              <ElSelect v-model="configForm.formUser" clearable>
                <ElOption
                  v-for="(item, idx) in userFieldOnFormOptions"
                  :key="idx"
                  :label="item.title"
                  :value="item.field"
                  :disabled="!item.required"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.FORM_DEPT_LEADER
              "
              label="表单内部门字段"
              name="formDept"
            >
              <ElSelect v-model="configForm.formDept" clearable>
                <ElOption
                  v-for="(item, idx) in deptFieldOnFormOptions"
                  :key="idx"
                  :label="item.title"
                  :value="item.field"
                  :disabled="!item.required"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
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
              <ElSelect v-model="configForm.deptLevel" clearable>
                <ElOption
                  v-for="(item, index) in MULTI_LEVEL_DEPT"
                  :key="index"
                  :label="item.label"
                  :value="item.value"
                />
              </ElSelect>
            </ElFormItem>
            <ElFormItem
              v-if="
                configForm.candidateStrategy ===
                BpmCandidateStrategyEnum.EXPRESSION
              "
              label="流程表达式"
              name="expression"
            >
              <ElInput
                v-model="configForm.expression"
                type="textarea"
                clearable
              />
            </ElFormItem>
          </ElForm>
        </div>
      </ElTabPane>
      <ElTabPane
        label="表单字段权限"
        name="fields"
        v-if="formType === BpmModelFormType.NORMAL"
      >
        <FieldsPermissionSetting
          v-model="fieldsPermissionConfig"
          title="字段权限"
          :writable="false"
        />
      </ElTabPane>
    </ElTabs>
  </Drawer>
</template>
