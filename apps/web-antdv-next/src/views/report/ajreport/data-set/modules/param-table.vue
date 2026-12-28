<!-- 数据集查询参数：参数表格 + JS 校验规则弹窗 -->
<script lang="ts" setup>
import type { ParamRow } from '../constants';

import { computed, ref, toRaw } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import { AJ_DATA_SET_PERMISSION } from '@vben/constants';
import { IconifyIcon } from '@vben/icons';
import { AJ_MONACO_MODE } from '@vben/plugins/ajreport/components';

import {
  AutoComplete,
  Button,
  Checkbox,
  Input,
  message,
  Table,
} from 'antdv-next';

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

const rowKeys = new WeakMap<object, number>(); // 表格行的 key：行没有稳定的唯一字段（内容都可编辑），按行对象分配，增删行不错位
let lastRowKey = 0;

/** 取表格行的 key */
function getRowKey(row: object): number {
  const raw = toRaw(row);
  let key = rowKeys.get(raw);
  if (key === undefined) {
    key = ++lastRowKey;
    rowKeys.set(raw, key);
  }
  return key;
}

/**
 * 没有脚本权限时，带校验规则的参数不能改名、改类型、删除：后端按「参数名 + 规则 + 是否 sql 片段」比对脚本，改了保存会被拒
 */
function isRuleLocked(row: ParamRow) {
  return !hasScript.value && !!row.validationScript?.trim();
}

const columns = [
  { title: '序号', key: 'index', align: 'center', width: 60 },
  { title: '参数名', key: 'name', align: 'center' },
  { title: '描述', key: 'description', align: 'center' },
  { title: '数据类型', key: 'type', align: 'center' },
  { title: '示例值', key: 'sampleValue', align: 'center' },
  { title: '是否必填', key: 'required', align: 'center', width: 90 },
  { title: '校验', key: 'rule', align: 'center', width: 170 },
  { title: '操作', key: 'action', align: 'center', width: 80 },
] as const;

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
    message.warning('请先填写校验规则');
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
    message.warning('当前示例值校验不通过');
  } else {
    message.success(`返回结果：${result}`);
  }
}
</script>

<template>
  <div>
    <Button type="primary" ghost class="mb-2" @click="handleAdd">
      <template #icon>
        <IconifyIcon icon="lucide:plus" />
      </template>
      添加参数
    </Button>
    <Table
      :columns="columns as any"
      :data-source="params"
      :pagination="false"
      :row-key="getRowKey"
      bordered
      size="small"
    >
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'index'">{{ index + 1 }}</template>
        <template v-else-if="column.key === 'name'">
          <Input
            v-model:value="record.name"
            :disabled="record.nameLocked || isRuleLocked(record as ParamRow)"
            :maxlength="50"
          />
        </template>
        <template v-else-if="column.key === 'description'">
          <Input v-model:value="record.description" :maxlength="100" />
        </template>
        <template v-else-if="column.key === 'type'">
          <AutoComplete
            v-model:value="record.type"
            :disabled="isRuleLocked(record as ParamRow)"
            :options="AJ_PARAM_TYPE_OPTIONS"
            allow-clear
            class="w-full"
          />
        </template>
        <template v-else-if="column.key === 'sampleValue'">
          <Input v-model:value="record.sampleValue" :maxlength="1080" />
        </template>
        <template v-else-if="column.key === 'required'">
          <Checkbox v-model:checked="record.required" />
        </template>
        <template v-else-if="column.key === 'rule'">
          <Button
            v-if="hasScript || record.validationScript"
            type="link"
            size="small"
            @click="openRuleEditor(record as ParamRow)"
          >
            {{ hasScript ? '校验规则' : '查看规则' }}
          </Button>
          <Button
            v-if="hasScript"
            type="link"
            size="small"
            :disabled="!record.validationScript"
            @click="verifyRule(record as ParamRow, record.validationScript)"
          >
            校验
          </Button>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            type="link"
            size="small"
            danger
            :disabled="isRuleLocked(record as ParamRow)"
            @click="handleRemove(index)"
          >
            删除
          </Button>
        </template>
      </template>
    </Table>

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
          <Button v-if="hasScript" @click="verifyRule(ruleRow, ruleScript)">
            测试
          </Button>
        </div>
      </template>
    </RuleModal>
  </div>
</template>
