<script setup lang="ts">
import type { Ref } from 'vue';

import type { SimpleFlowNode } from '../../consts';

import type { DeptSimpleRespVO } from '#/api/system/dept';
import type { UserSimpleRespVO } from '#/api/system/user';

import { inject, ref } from 'vue';

import { useVbenDrawer } from '@vben/common-ui';
import {
  BpmFieldPermissionType,
  BpmModelFormType,
  BpmNodeTypeEnum,
} from '@vben/constants';
import { IconifyIcon } from '@vben/icons';

import { ElInput, ElTabPane, ElTabs, ElText, ElTooltip } from 'element-plus';

import { START_USER_BUTTON_SETTING } from '../../consts';
import {
  useFormFieldsPermission,
  useNodeName,
  useWatchNode,
} from '../../helpers';
import FieldsPermissionSetting from './modules/fields-permission-setting.vue';

defineOptions({ name: 'StartUserNodeConfig' });

const props = defineProps<{
  flowNode: SimpleFlowNode;
}>();

const startUserIds = inject<Ref<any[]>>('startUserIds'); // 可发起流程的用户编号
const startDeptIds = inject<Ref<any[]>>('startDeptIds'); // 可发起流程的部门编号
const userOptions = inject<Ref<UserSimpleRespVO[]>>('userList');
const deptOptions = inject<Ref<DeptSimpleRespVO[]>>('deptList');
const currentNode = useWatchNode(props);
// 节点名称
// @ts-expect-error inputRef 只由模板 ref="inputRef" 绑定，供 useNodeName 显示输入框后聚焦；vue-tsc 不把字符串 ref 计为读取
const { nodeName, showInput, clickIcon, changeNodeName, inputRef } =
  useNodeName(BpmNodeTypeEnum.START_USER_NODE);
const activeTabName = ref('user');

const {
  formType,
  fieldsPermissionConfig,
  getNodeConfigFormFields,
  getFieldsPermission,
} = useFormFieldsPermission(BpmFieldPermissionType.WRITE);

/** 按编号拼接用户昵称 */
function getUserNicknames(userIds: number[]): string {
  if (!userIds || userIds.length === 0) {
    return '';
  }
  const nicknames: string[] = [];
  userIds.forEach((userId) => {
    const found = userOptions?.value.find((item) => item.id === userId);
    if (found && found.nickname) {
      nicknames.push(found.nickname);
    }
  });
  return nicknames.join(',');
}

/** 按编号拼接部门名称 */
function getDeptNames(deptIds: number[]): string {
  if (!deptIds || deptIds.length === 0) {
    return '';
  }
  const deptNames: string[] = [];
  deptIds.forEach((deptId) => {
    const found = deptOptions?.value.find((item) => item.id === deptId);
    if (found && found.name) {
      deptNames.push(found.name);
    }
  });
  return deptNames.join(',');
}

const [Drawer, drawerApi] = useVbenDrawer({
  header: true,
  closable: true,
  onCancel() {
    drawerApi.setState({ isOpen: false });
  },
  onConfirm() {
    saveConfig();
  },
});

/** 保存配置 */
async function saveConfig() {
  activeTabName.value = 'user';
  currentNode.value.name = nodeName.value!;
  currentNode.value.showText = '已设置';
  // 设置表单权限
  currentNode.value.fieldsPermission = getFieldsPermission();
  // 设置发起人的按钮权限
  currentNode.value.buttonsSetting = START_USER_BUTTON_SETTING;
  drawerApi.setState({ isOpen: false });
  return true;
}

/** 显示发起人节点配置，由父组件传过来 */
function showStartUserNodeConfig(node: SimpleFlowNode) {
  nodeName.value = node.name;
  // 表单字段权限
  getNodeConfigFormFields(node.fieldsPermission);
  drawerApi.open();
}

defineExpose({ showStartUserNodeConfig });
</script>
<template>
  <Drawer>
    <template #title>
      <div class="config-header">
        <ElInput
          ref="inputRef"
          v-if="showInput"
          type="text"
          class="focus:border-blue-500 focus:shadow-[0_0_0_2px_rgba(24,144,255,0.2)] focus:outline-none"
          @blur="changeNodeName()"
          @keyup.enter="changeNodeName()"
          v-model="nodeName"
          :placeholder="nodeName"
        />
        <div v-else class="node-name">
          {{ nodeName }}
          <IconifyIcon
            class="ml-1"
            icon="lucide:edit-3"
            :size="16"
            @click="clickIcon()"
          />
        </div>
      </div>
    </template>
    <ElTabs v-model="activeTabName" type="card">
      <ElTabPane label="权限" name="user">
        <ElText
          v-if="
            (!startUserIds || startUserIds.length === 0) &&
            (!startDeptIds || startDeptIds.length === 0)
          "
        >
          全部成员可以发起流程
        </ElText>
        <div v-else-if="startUserIds && startUserIds.length > 0">
          <ElText v-if="startUserIds.length === 1">
            {{ getUserNicknames(startUserIds) }} 可发起流程
          </ElText>
          <ElText v-else>
            <ElTooltip
              class="box-item"
              effect="dark"
              placement="top"
              :content="getUserNicknames(startUserIds)"
            >
              {{ getUserNicknames(startUserIds.slice(0, 2)) }} 等
              {{ startUserIds.length }} 人可发起流程
            </ElTooltip>
          </ElText>
        </div>
        <div v-else-if="startDeptIds && startDeptIds.length > 0">
          <ElText v-if="startDeptIds.length === 1">
            {{ getDeptNames(startDeptIds) }} 可发起流程
          </ElText>
          <ElText v-else>
            <ElTooltip
              class="box-item"
              effect="dark"
              placement="top"
              :content="getDeptNames(startDeptIds)"
            >
              {{ getDeptNames(startDeptIds.slice(0, 2)) }} 等
              {{ startDeptIds.length }} 个部门可发起流程
            </ElTooltip>
          </ElText>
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
        />
      </ElTabPane>
    </ElTabs>
  </Drawer>
</template>
