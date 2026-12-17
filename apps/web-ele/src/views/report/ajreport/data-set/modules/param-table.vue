<!-- 数据集查询参数：参数表格 + JS 校验规则弹窗 -->
<script lang="ts" setup>
import type { ParamRow } from '../constants';

import { computed, ref } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { AJ_DATA_SET_PERMISSION } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { AJ_MONACO_MODE } from '@vben/plugins/ajreport/components';

import {
  ElButton,
  ElCheckbox,
  ElInput,
  ElMessage,
  ElOption,
  ElSelect,
  ElTable,
  ElTableColumn,
} from 'element-plus';

import { verifyDataSetParam } from '#/api/report/ajreport/data-set';

import {
  AJ_PARAM_TYPE_OPTIONS,
  AJ_VALIDATION_RULE_TEMPLATE,
} from '../constants';
import ScriptEditor from './script-editor.vue';

const props = defineProps<{
  setCode?: string; // 数据集编码，校验规则时提交给脚本
}>();

const params = defineModel<ParamRow[]>({ required: true }); // 参数列表，由父组件持有

const { hasAccessByCodes } = useAccess();

const hasScript = computed(() =>
  hasAccessByCodes([AJ_DATA_SET_PERMISSION.SCRIPT]),
); // 有脚本权限才能新增、修改 JS 校验规则

/**
 * 没有脚本权限时，带校验规则的参数不能改名、改类型、删除：后端按「参数名 + 规则 + 是否 sql 片段」比对脚本，改了保存会被拒
 */
function isRuleLocked(row: ParamRow) {
  return !hasScript.value && !!row.validationScript?.trim();
}

/** 添加参数 */
function handleAdd() {
  params.value.push({
    name: '',
    description: '',
    type: '',
    sampleValue: '',
    required: true,
    validationScript: '', // 默认空串，没有脚本权限的用户也能保存纯参数
  });
}

/** 移除参数 */
function handleRemove(index: number) {
  params.value.splice(index, 1);
}

// ==================== JS 校验规则 ====================

const ruleScript = ref('');
const ruleRow = ref<ParamRow>();

const [RuleModal, ruleModalApi] = useVbenModal({
  closeOnClickModal: false,
  closeOnPressEscape: false,
  destroyOnClose: true,
  onConfirm() {
    if (!hasScript.value) {
      ruleModalApi.close();
      return;
    }
    if (ruleRow.value) {
      // 没改动的初始模板等价于不校验，存空串，避免每个参数都被当成带脚本
      ruleRow.value.validationScript =
        ruleScript.value.trim() === AJ_VALIDATION_RULE_TEMPLATE
          ? ''
          : ruleScript.value;
    }
    ruleModalApi.close();
  },
});

/** 打开校验规则：只读用户看到的就是库里的内容；可编辑时空规则给出初始模板 */
function openRuleEditor(row: ParamRow) {
  ruleRow.value = row;
  ruleScript.value =
    row.validationScript ||
    (hasScript.value ? AJ_VALIDATION_RULE_TEMPLATE : '');
  ruleModalApi.open();
}

/** 校验：用示例值跑一遍 JS 规则（需要脚本权限） */
async function verifyRule(row: ParamRow | undefined, script?: string) {
  if (!row) {
    return;
  }
  if (!script || !script.trim()) {
    ElMessage.warning('请先填写校验规则');
    return;
  }
  // 整行参数提交，脚本里可以读 data.sampleItem、data.paramName 等
  const { id: _id, nameLocked: _nameLocked, ...param } = row;
  const result = await verifyDataSetParam({
    ...param,
    setCode: props.setCode,
    validationScript: script,
  });
  // 只有 false、null 算不通过；空串等其他返回值是替换后的参数值，算通过
  if (result === false || result === null || result === undefined) {
    ElMessage.warning('当前示例值校验不通过');
  } else {
    ElMessage.success(`返回结果：${result}`);
  }
}
</script>

<template>
  <div class="w-full">
    <ElButton type="primary" plain class="mb-2" @click="handleAdd">
      <IconifyIcon icon="lucide:plus" class="mr-1" />
      添加参数
    </ElButton>
    <ElTable :data="params" border size="small">
      <ElTableColumn label="序号" type="index" align="center" width="60" />
      <ElTableColumn label="参数名" align="center" min-width="130">
        <template #default="{ row }">
          <ElInput
            v-model="row.name"
            :disabled="row.nameLocked || isRuleLocked(row as ParamRow)"
            :maxlength="50"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="描述" align="center" min-width="130">
        <template #default="{ row }">
          <ElInput v-model="row.description" :maxlength="100" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="数据类型" align="center" min-width="130">
        <template #default="{ row }">
          <ElSelect
            v-model="row.type"
            :disabled="isRuleLocked(row as ParamRow)"
            filterable
            allow-create
            default-first-option
            clearable
          >
            <ElOption
              v-for="item in AJ_PARAM_TYPE_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </ElSelect>
        </template>
      </ElTableColumn>
      <ElTableColumn label="示例值" align="center" min-width="130">
        <template #default="{ row }">
          <ElInput v-model="row.sampleValue" :maxlength="1080" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="是否必填" align="center" width="90">
        <template #default="{ row }">
          <ElCheckbox v-model="row.required" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="校验" align="center" width="170">
        <template #default="{ row }">
          <ElButton
            v-if="hasScript || row.validationScript"
            link
            type="primary"
            @click="openRuleEditor(row as ParamRow)"
          >
            {{ hasScript ? '校验规则' : '查看规则' }}
          </ElButton>
          <ElButton
            v-if="hasScript"
            link
            type="warning"
            :disabled="!row.validationScript"
            @click="verifyRule(row as ParamRow, row.validationScript)"
          >
            校验
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="80">
        <template #default="{ row, $index }">
          <ElButton
            link
            type="danger"
            :disabled="isRuleLocked(row as ParamRow)"
            @click="handleRemove($index)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <RuleModal
      :title="hasScript ? '自定义高级规则' : '自定义高级规则（只读）'"
      :confirm-text="hasScript ? '保存' : '关闭'"
      :show-cancel-button="hasScript"
      class="w-3/5"
    >
      <ScriptEditor
        v-model="ruleScript"
        :mode="AJ_MONACO_MODE.JAVASCRIPT"
        :readonly="!hasScript"
        height="360px"
      />
      <template #prepend-footer>
        <div class="flex flex-auto items-center">
          <ElButton
            v-if="hasScript"
            type="warning"
            @click="verifyRule(ruleRow, ruleScript)"
          >
            测试
          </ElButton>
        </div>
      </template>
    </RuleModal>
  </div>
</template>
