<script lang="ts" setup>
import type { PropType } from 'vue';

import { ref } from 'vue';

import {
  AJ_TABLE_COLUMN_DISPLAY_TYPE,
  AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS,
  AJ_TABLE_CONDITION_OPERATOR_OPTIONS,
  cloneDeep,
  Icon,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import {
  Button,
  Form,
  FormItem,
  Input,
  Modal,
  Select,
  Table,
} from 'antdv-next';

import ColorPicker from './color-picker.vue';

const props = defineProps({
  formData: {
    type: Array as PropType<any[]>,
    default: undefined,
  },
});
const emit = defineEmits<{
  'update:formData': [formData: any[] | undefined];
  change: [formData: any[] | undefined];
}>();

/** 表格列：名称、key值、宽度、操作 */
const columns = [
  { title: '名称', dataIndex: 'name', width: 60 },
  { title: 'key值', dataIndex: 'key', width: 70 },
  { title: '宽度', dataIndex: 'width', width: 50 },
  { title: '操作', key: 'action', width: 90 },
];

/** 列的对齐方式（保存为列的 align）；不选（清空）时跟随全局的文字位置 */
const COLUMN_ALIGN_OPTIONS = [
  { label: '左对齐', value: 'left' },
  { label: '居中', value: 'center' },
  { label: '右对齐', value: 'right' },
];

const dialogVisible = ref(false);
const rowFormData = ref<Record<string, any>>({
  name: '',
  key: '',
  width: '',
});
const flag = ref(true); // true 新增， false 编辑
const indexEditor = ref(-1); // 编辑第几个数据

/** 回传修改后的数组 */
function emitFormData() {
  emit('update:formData', props.formData);
  emit('change', props.formData);
}

/** 新增 */
function handleAddClick() {
  rowFormData.value = { displayType: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT };
  flag.value = true;
  dialogVisible.value = true;
}

/** 编辑：原有的列没有显示方式字段，按纯文本显示在下拉里 */
function handleEditorClick(index: number, row: any) {
  flag.value = false;
  rowFormData.value = {
    displayType: AJ_TABLE_COLUMN_DISPLAY_TYPE.TEXT,
    ...cloneDeep(row),
  };
  indexEditor.value = index;
  dialogVisible.value = true;
}

/** 新增一条条件规则：默认「大于」，颜色留空待选 */
function handleAddRule() {
  if (!Array.isArray(rowFormData.value.conditions)) {
    rowFormData.value.conditions = [];
  }
  rowFormData.value.conditions.push({
    operator: '>',
    value: '',
    color: '',
    backgroundColor: '',
  });
}

/** 删除一条条件规则 */
function handleDeleteRule(index: number) {
  rowFormData.value.conditions.splice(index, 1);
}

/** 关闭 */
function handleClose() {
  dialogVisible.value = false;
}

/** 保存 */
function handleSaveClick() {
  if (flag.value) {
    // 新增
    props.formData!.push(rowFormData.value);
  } else {
    // 编辑
    props.formData![indexEditor.value] = rowFormData.value;
  }
  dialogVisible.value = false;
  emitFormData();
}

/** 删除 */
function handleDeleteClick(index: number) {
  props.formData!.splice(index, 1);
  emitFormData();
}
</script>
<template>
  <div>
    <Button type="primary" size="small" ghost @click="handleAddClick">
      <Icon icon="ep:plus" />新增
    </Button>
    <Table
      class="w-full"
      :columns="columns"
      :data-source="formData"
      :pagination="false"
      :row-key="(_row: any, index?: number) => index!"
      size="small"
    >
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'action'">
          <div class="button-group">
            <Button
              class="!px-0"
              size="small"
              type="link"
              @click="handleEditorClick(index, record)"
            >
              编辑
            </Button>
            <Button
              class="!px-0"
              danger
              size="small"
              type="link"
              @click="handleDeleteClick(index)"
            >
              删除
            </Button>
          </div>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="dialogVisible"
      title="新增"
      width="30%"
      wrap-class-name="aj-dashboard-designer-modal"
      @cancel="handleClose"
    >
      <Form
        :label-col="{ style: { width: '80px' } }"
        :model="rowFormData"
        @submit.prevent
      >
        <FormItem label="名称:">
          <Input
            v-model:value.trim="rowFormData.name"
            allow-clear
            placeholder="请输入名称"
          />
        </FormItem>
        <FormItem label="key值:">
          <Input
            v-model:value.trim="rowFormData.key"
            allow-clear
            placeholder="请输入key值"
          />
        </FormItem>
        <FormItem label="宽度:">
          <Input
            v-model:value.trim="rowFormData.width"
            allow-clear
            placeholder="请输入宽度"
          />
        </FormItem>
        <!-- 该列表头和内容的对齐；不选时跟随「表头设置」「表体设置」里的文字位置 -->
        <FormItem label="对齐方式:">
          <Select
            v-model:value="rowFormData.align"
            allow-clear
            :options="COLUMN_ALIGN_OPTIONS"
            placeholder="跟随全局"
          />
        </FormItem>
        <!-- HTML 只保留加粗、斜体、换行，其余标签、属性在渲染和导出时去掉（见 tableHtml.ts）；
             图片只显示 http、https 或本站路径的地址（见 imageUrl.ts），导出为原值 -->
        <FormItem label="显示方式:">
          <Select
            v-model:value="rowFormData.displayType"
            :options="AJ_TABLE_COLUMN_DISPLAY_TYPE_OPTIONS"
          />
        </FormItem>
        <!-- 条件样式：按顺序匹配，第一条满足且配了颜色的规则生效；空值只匹配「为空」（见 tableCondition.ts） -->
        <FormItem label="条件样式:">
          <div class="w-full">
            <div
              v-for="(rule, ruleIndex) in rowFormData.conditions"
              :key="ruleIndex"
              class="mb-[6px] flex flex-wrap items-center gap-[6px]"
            >
              <Select
                v-model:value="rule.operator"
                class="!w-[100px]"
                :options="AJ_TABLE_CONDITION_OPERATOR_OPTIONS"
              />
              <Input
                v-if="rule.operator !== 'empty'"
                v-model:value="rule.value"
                class="!w-[100px]"
                placeholder="比较值"
              />
              <span class="text-[12px]">文字</span>
              <div class="w-[150px]">
                <ColorPicker v-model:value="rule.color" />
              </div>
              <span class="text-[12px]">背景</span>
              <div class="w-[150px]">
                <ColorPicker v-model:value="rule.backgroundColor" />
              </div>
              <Button
                danger
                size="small"
                type="link"
                @click="handleDeleteRule(Number(ruleIndex))"
              >
                删除
              </Button>
            </div>
            <Button size="small" @click="handleAddRule">
              <Icon icon="ep:plus" />新增规则
            </Button>
          </div>
        </FormItem>
      </Form>
      <template #footer>
        <Button size="small" @click="dialogVisible = false">取 消</Button>
        <Button size="small" type="primary" @click="handleSaveClick">
          确 定
        </Button>
      </template>
    </Modal>
  </div>
</template>
