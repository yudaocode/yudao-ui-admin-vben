<script lang="ts" setup>
import type { PropType } from 'vue';

import { ref } from 'vue';

import {
  cloneDeep,
  Icon,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import { Button, Form, FormItem, Input, Modal, Table } from 'antdv-next';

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

/** 表格列：名称、key值、最大值、操作 */
const columns = [
  { title: '名称', dataIndex: 'name', width: 90 },
  { title: 'key值', dataIndex: 'key', width: 90 },
  { title: '最大值', dataIndex: 'max', width: 70 },
  { title: '操作', key: 'action', width: 90 },
];

const dialogVisible = ref(false);
const rowFormData = ref<Record<string, any>>({
  name: '',
  key: '',
  max: '',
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
  rowFormData.value = {};
  flag.value = true;
  dialogVisible.value = true;
}

/** 编辑 */
function handleEditorClick(index: number, row: any) {
  flag.value = false;
  rowFormData.value = cloneDeep(row);
  indexEditor.value = index;
  dialogVisible.value = true;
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
        :label-col="{ style: { width: '60px' } }"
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
        <FormItem label="最大值:">
          <Input
            v-model:value.trim="rowFormData.max"
            allow-clear
            placeholder="请输入最大值"
          />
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
