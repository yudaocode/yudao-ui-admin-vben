<!-- 数据集数据转换：转换流程 + JS/Java 脚本弹窗 + 字典翻译弹窗 -->
<script lang="ts" setup>
import type { TransformRow } from '../constants';

import { computed, ref, toRaw } from 'vue';

import { useAccess } from '@vben/access';
import { useVbenModal } from '@vben/common-ui';
import {
  AJ_DATA_SET_PERMISSION,
  AJ_SCRIPT_TRANSFORM_TYPES,
  AJ_TRANSFORM_STAGE,
  AJ_TRANSFORM_TYPE,
  DICT_TYPE,
} from '@vben/constants';
import { getStringDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import { Alert, Button, Input, message, Select, Table } from 'antdv-next';

import {
  AJ_GROOVY_TRANSFORM_TEMPLATE,
  AJ_JS_TRANSFORM_TEMPLATE,
  AJ_SCRIPT_TRANSFORM_EDITOR,
} from '../constants';
import ScriptEditor from './script-editor.vue';

const transforms = defineModel<TransformRow[]>({ required: true }); // 转换列表，由父组件持有

const { hasAccessByCodes } = useAccess();

const hasScript = computed(() =>
  hasAccessByCodes([AJ_DATA_SET_PERMISSION.SCRIPT]),
); // 有脚本权限才能新增、修改、删除 JS/Groovy 转换

/** 是否 JS、Groovy 脚本转换 */
function isScriptTransform(item?: TransformRow) {
  return !!item && AJ_SCRIPT_TRANSFORM_TYPES.includes(item.type);
}

/** 是否前置转换 */
function isBeforeStage(item?: TransformRow) {
  return item?.stage === AJ_TRANSFORM_STAGE.BEFORE;
}

/** 没有脚本权限时，已有的脚本转换不能改类型、改内容、删除 */
function canEditTransform(item: TransformRow) {
  return hasScript.value || !isScriptTransform(item);
}

/**
 * 没有脚本权限时，转换链里有脚本转换就不能增删转换：dict 的增删会改变脚本的输入或输出，后端按脚本链变化拒绝。
 * 只有 dict 的链不受限
 */
const chainLocked = computed(
  () => !hasScript.value && transforms.value.some(isScriptTransform),
);

/** 能否删除转换 */
function canRemoveTransform(item: TransformRow) {
  return canEditTransform(item) && !chainLocked.value;
}

/** 执行阶段的选项：前置处理只支持 JS、Groovy 脚本，且需要脚本权限 */
function getStageOptions(item: TransformRow) {
  return [
    {
      label: '前置处理',
      value: AJ_TRANSFORM_STAGE.BEFORE,
      disabled: !hasScript.value || item.type === AJ_TRANSFORM_TYPE.DICT,
    },
    { label: '后置转换', value: AJ_TRANSFORM_STAGE.AFTER },
  ];
}

/** 转换类型的选项：没有脚本权限时不提供脚本类型（已有的保留以便显示）；前置处理不提供 dict */
function getTypeOptions(item: TransformRow) {
  return getStringDictOptions(
    DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE,
  ).filter((option) => {
    const value = option.value as string;
    if (isBeforeStage(item) && !AJ_SCRIPT_TRANSFORM_TYPES.includes(value)) {
      return false;
    }
    return (
      hasScript.value ||
      !AJ_SCRIPT_TRANSFORM_TYPES.includes(value) ||
      value === item.type
    );
  });
}

/** 新增转换：key 取当前最大值 + 1，与父组件回填时生成的 key 不冲突 */
function handleAdd() {
  let key = 0;
  for (const item of transforms.value) {
    key = Math.max(key, item.key);
  }
  key += 1;
  transforms.value.push({
    key,
    type: '',
    transformScript: '',
    stage: AJ_TRANSFORM_STAGE.AFTER,
  });
}

/** 切换阶段：改成前置时，不是脚本的类型（dict）清空，需重新选 JS 或 Groovy */
function handleStageChange(item: TransformRow, stage: any) {
  item.stage =
    stage === AJ_TRANSFORM_STAGE.BEFORE
      ? AJ_TRANSFORM_STAGE.BEFORE
      : AJ_TRANSFORM_STAGE.AFTER;
  if (isBeforeStage(item) && item.type && !isScriptTransform(item)) {
    item.type = '';
    item.transformScript = '';
  }
}

/** 切换类型：换成该类型的初始内容 */
function handleTypeChange(item: TransformRow) {
  switch (item.type) {
    case AJ_TRANSFORM_TYPE.GROOVY: {
      item.transformScript = AJ_GROOVY_TRANSFORM_TEMPLATE;
      break;
    }
    case AJ_TRANSFORM_TYPE.JS: {
      item.transformScript = AJ_JS_TRANSFORM_TEMPLATE;
      break;
    }
    default: {
      item.transformScript = '';
    }
  }
}

/** 排序：没有脚本权限时不和脚本转换互换位置（会改变脚本链）；两个 dict 互换不影响脚本，允许 */
function canMove(index: number, offset: number) {
  const target = index + offset;
  if (target < 0 || target >= transforms.value.length) {
    return false;
  }
  if (hasScript.value) {
    return true;
  }
  return (
    !isScriptTransform(transforms.value[index]) &&
    !isScriptTransform(transforms.value[target])
  );
}

/** 调整数据转换的顺序 */
function handleMove(index: number, offset: number) {
  const list = transforms.value;
  const [item] = list.splice(index, 1);
  list.splice(index + offset, 0, item!);
}

/** 删除数据转换 */
function handleRemove(index: number) {
  transforms.value.splice(index, 1);
}

const editingTransform = ref<TransformRow>();

/** 打开转换的编辑弹窗：脚本、字典翻译 */
function openEditor(item: TransformRow) {
  editingTransform.value = item;
  if (isScriptTransform(item)) {
    scriptValue.value =
      item.transformScript ||
      (item.type === AJ_TRANSFORM_TYPE.JS
        ? AJ_JS_TRANSFORM_TEMPLATE
        : AJ_GROOVY_TRANSFORM_TEMPLATE);
    scriptModalApi.open();
  } else if (item.type === AJ_TRANSFORM_TYPE.DICT) {
    dictRows.value = parseDict(item.transformScript);
    dictModalApi.open();
  }
}

// ==================== JS / Groovy 脚本 ====================

const scriptValue = ref('');
const scriptEditor = computed(
  () =>
    AJ_SCRIPT_TRANSFORM_EDITOR[editingTransform.value?.type ?? ''] ??
    AJ_SCRIPT_TRANSFORM_EDITOR[AJ_TRANSFORM_TYPE.JS]!,
);
const scriptTitle = computed(
  () =>
    `${isBeforeStage(editingTransform.value) ? '前置处理' : '后置转换'} - ${scriptEditor.value.title}`,
);
const scriptStageTip = computed(() =>
  isBeforeStage(editingTransform.value)
    ? '前置处理：查询前执行，data 只有 1 行，即本次查询参数（{参数名: 值}）；返回结果的第 1 行作为新的查询参数，值只能是字符串、数字、布尔或它们的数组，仍按值绑定，不能改写 loginUserId 等登录用户变量。'
    : '后置转换：查询后执行，data 是查询结果的数据行；返回的数据行交给下一个转换或作为数据集结果。',
); // 前置、后置的入参与返回值不同，弹窗内提示

const [ScriptModal, scriptModalApi] = useVbenModal({
  closeOnClickModal: false,
  closeOnPressEscape: false,
  destroyOnClose: true,
  onConfirm() {
    if (hasScript.value && editingTransform.value) {
      editingTransform.value.transformScript = scriptValue.value;
    }
    scriptModalApi.close();
  },
});

// ==================== 字典翻译：{字段: {键: 显示值}} ====================

interface DictItem {
  name: string;
  value: string;
}
interface DictField {
  name: string;
  children: DictItem[];
}

const dictRows = ref<DictField[]>([]);
const dictColumns = [
  { title: '键', key: 'name' },
  { title: '显示值', key: 'value' },
  { title: '操作', key: 'action', align: 'center', width: 110 },
];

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

/** 创建字典项 */
function newDictItem(): DictItem {
  return {
    name: '',
    value: '',
  };
}

/** 创建字典字段 */
function newDictField(): DictField {
  return {
    name: '',
    children: [newDictItem()],
  };
}

function isPlainObject(value: unknown): value is Record<string, any> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** 解析字典配置：根和字段的映射都必须是 JSON 对象，否则按空配置；空映射保留一行可编辑项 */
function parseDict(dictConfig: string | undefined): DictField[] {
  if (!dictConfig) {
    return [newDictField()];
  }
  try {
    const obj = JSON.parse(dictConfig);
    if (!isPlainObject(obj)) {
      message.error('字典配置不是 JSON 对象，已按空配置打开');
      return [newDictField()];
    }
    const fields = Object.keys(obj).map((name) => {
      const valid = isPlainObject(obj[name]);
      if (!valid && obj[name] !== null) {
        message.error(`字段 ${name} 的映射不是 JSON 对象，已按空映射打开`);
      }
      const mapping = valid ? obj[name] : {};
      const children = Object.keys(mapping).map((key) => ({
        name: key,
        value: String(mapping[key] ?? ''),
      }));
      return {
        name,
        children: children.length > 0 ? children : [newDictItem()],
      };
    });
    return fields.length > 0 ? fields : [newDictField()];
  } catch {
    message.error('字典配置不是合法的 JSON，已按空配置打开');
    return [newDictField()];
  }
}

const [DictModal, dictModalApi] = useVbenModal({
  closeOnClickModal: false,
  destroyOnClose: true,
  onConfirm() {
    // 用无原型对象和 Set：toString、constructor、__proto__ 等都是合法的字段名、键，不能和 Object 原型上的属性混淆
    const result: Record<string, Record<string, string>> = Object.create(null);
    const names = new Set<string>();
    for (const field of dictRows.value) {
      const name = field.name.trim();
      if (!name) {
        continue;
      }
      if (names.has(name)) {
        message.error(`字段名重复：${name}`);
        return;
      }
      names.add(name);
      const mapping: Record<string, string> = Object.create(null);
      for (const item of field.children) {
        if (item.name === '' && item.value === '') {
          continue;
        }
        mapping[item.name] = item.value;
      }
      result[name] = mapping;
    }
    if (names.size === 0) {
      message.error('请至少配置一个字段');
      return;
    }
    if (editingTransform.value) {
      editingTransform.value.transformScript = JSON.stringify(result);
    }
    dictModalApi.close();
  },
});
</script>

<template>
  <div>
    <div
      class="flex flex-wrap items-center gap-y-3 rounded border border-solid border-border p-3"
    >
      <template v-for="(item, index) in transforms" :key="item.key">
        <div
          class="flex flex-col items-center gap-1 rounded border border-solid border-primary/30 bg-primary/5 px-3 py-2"
        >
          <span class="text-xs text-muted-foreground">{{ index + 1 }}</span>
          <Select
            :value="item.stage || AJ_TRANSFORM_STAGE.AFTER"
            :options="getStageOptions(item)"
            :disabled="!canEditTransform(item)"
            class="!w-32"
            @update:value="(stage) => handleStageChange(item, stage)"
          />
          <Select
            v-model:value="item.type"
            :options="getTypeOptions(item)"
            :disabled="!canEditTransform(item)"
            placeholder="转换类型"
            class="!w-32"
            @change="handleTypeChange(item)"
          />
          <div class="flex items-center">
            <Button
              type="link"
              size="small"
              :disabled="!item.type"
              @click="openEditor(item)"
            >
              {{ canEditTransform(item) ? '编辑' : '查看' }}
            </Button>
            <Button
              type="text"
              size="small"
              :disabled="!canMove(index, -1)"
              @click="handleMove(index, -1)"
            >
              <IconifyIcon icon="lucide:arrow-left" />
            </Button>
            <Button
              type="text"
              size="small"
              :disabled="!canMove(index, 1)"
              @click="handleMove(index, 1)"
            >
              <IconifyIcon icon="lucide:arrow-right" />
            </Button>
            <Button
              type="text"
              size="small"
              danger
              :disabled="!canRemoveTransform(item)"
              @click="handleRemove(index)"
            >
              <IconifyIcon icon="lucide:trash-2" />
            </Button>
          </div>
        </div>
        <IconifyIcon
          icon="lucide:chevron-right"
          class="mx-2 text-muted-foreground"
        />
      </template>
      <Button :disabled="chainLocked" @click="handleAdd">
        <template #icon>
          <IconifyIcon icon="lucide:plus" />
        </template>
        新增转换
      </Button>
    </div>
    <div v-if="!hasScript" class="mt-2 text-xs text-muted-foreground">
      没有脚本权限（report:aj:data-set:script）：JS、Java
      脚本只能查看，不能新增、修改（含执行阶段）、删除；含脚本的转换链也不能增删、调整与脚本之间的顺序；前置处理只能是脚本。
    </div>

    <!-- 数据转换：JS / Java 脚本 -->
    <ScriptModal
      :title="scriptTitle"
      :confirm-text="hasScript ? '保存' : '关闭'"
      :show-cancel-button="hasScript"
      class="w-3/5"
    >
      <Alert
        class="mb-2"
        type="info"
        :closable="false"
        :title="scriptStageTip"
      />
      <ScriptEditor
        v-model="scriptValue"
        :mode="scriptEditor.mode"
        :readonly="!hasScript"
        height="420px"
      />
    </ScriptModal>

    <!-- 数据转换：字典翻译 -->
    <DictModal title="字典翻译" confirm-text="保存" class="w-3/5">
      <div
        v-for="(field, fieldIndex) in dictRows"
        :key="fieldIndex"
        class="mb-4"
      >
        <div class="mb-2 flex items-center">
          <span>字段名：</span>
          <Input
            v-model:value="field.name"
            class="!w-64"
            placeholder="结果集中的字段名"
          />
          <Button danger class="ml-2" @click="dictRows.splice(fieldIndex, 1)">
            <template #icon>
              <IconifyIcon icon="lucide:trash-2" />
            </template>
          </Button>
        </div>
        <Table
          :columns="dictColumns as any"
          :data-source="field.children"
          :pagination="false"
          :row-key="getRowKey"
          bordered
          size="small"
        >
          <template #bodyCell="{ column, record, index }">
            <template v-if="column.key === 'name'">
              <Input v-model:value="record.name" />
            </template>
            <template v-else-if="column.key === 'value'">
              <Input v-model:value="record.value" />
            </template>
            <template v-else-if="column.key === 'action'">
              <Button
                type="text"
                size="small"
                @click="field.children.splice(index + 1, 0, newDictItem())"
              >
                <IconifyIcon icon="lucide:plus" />
              </Button>
              <Button
                type="text"
                size="small"
                danger
                :disabled="field.children.length <= 1"
                @click="field.children.splice(index, 1)"
              >
                <IconifyIcon icon="lucide:trash-2" />
              </Button>
            </template>
          </template>
        </Table>
      </div>
      <Button @click="dictRows.push(newDictField())">
        <template #icon>
          <IconifyIcon icon="lucide:plus" />
        </template>
        新增字段
      </Button>
    </DictModal>
  </div>
</template>
