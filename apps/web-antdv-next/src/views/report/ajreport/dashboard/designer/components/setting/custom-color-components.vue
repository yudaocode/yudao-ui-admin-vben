<!--
 * @Descripttion: 组件右键菜单
 * @Author: qianlishi
 * @Date: 2021-6-25 14:48:27
 * @LastEditors: qianlishi
 * @LastEditTime: 2021-12-13 17:38:44
-->
<script lang="ts" setup>
import type { PropType } from 'vue';

import { ref } from 'vue';

import { Icon } from '@vben/plugins/ajreport/dashboard/designer-shared';

import { Button, Form, FormItem, Modal, Table } from 'antdv-next';

import ColorPicker from './color-picker.vue';

//  色块的尺寸、圆角写在模板的 UnoCSS 类上，颜色是运行时的 :style
//  源 ElColorPicker（带预设色）改用同目录的 color-picker.vue（输入框 + 取色）
defineOptions({ name: 'CustomColorComponents' });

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

/** 表格列：颜色、位置（编辑）、操作（删除） */
const columns = [
  { title: '颜色', key: 'color', align: 'center' as const },
  { title: '位置', key: 'position', align: 'center' as const },
  { title: '操作', key: 'action', align: 'center' as const },
];

const colorValue = ref('');
const dialogVisible = ref(false);
const flag = ref(true); // true 新增， false 编辑
const indexEditor = ref(-1); // 编辑第几个数据

/** 回传修改后的数组 */
function emitFormData() {
  emit('update:formData', props.formData);
  emit('change', props.formData);
}

/** 弹出框关闭 */
function handleClose() {
  dialogVisible.value = false;
  colorValue.value = '';
}

/** 新增 */
function handleAddClick() {
  colorValue.value = '';
  flag.value = true;
  dialogVisible.value = true;
}

/** 确定 */
function handleSaveClick() {
  if (flag.value) {
    // 新增
    props.formData!.push({ color: colorValue.value });
  } else {
    // 编辑
    props.formData![indexEditor.value].color = colorValue.value;
  }
  dialogVisible.value = false;
  emitFormData();
}

/** 编辑 */
function handleEditorClick(index: number, row: any) {
  flag.value = false;
  colorValue.value = row.color;
  dialogVisible.value = true;
  indexEditor.value = index;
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
        <template v-if="column.key === 'color'">
          <span
            class="inline-block h-[20px] w-[20px] rounded-[5px]"
            :style="{ background: record.color }"
          ></span>
        </template>
        <template v-else-if="column.key === 'position'">
          <Button
            class="!px-0"
            size="small"
            type="link"
            @click="handleEditorClick(index, record)"
          >
            <Icon icon="ep:edit" /> 编辑
          </Button>
        </template>
        <template v-else-if="column.key === 'action'">
          <Button
            class="!px-0"
            danger
            size="small"
            type="link"
            @click="handleDeleteClick(index)"
          >
            <Icon icon="ep:delete" /> 删除
          </Button>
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
      <Form @submit.prevent>
        <FormItem label="颜色">
          <div class="w-[200px]">
            <ColorPicker v-model:value="colorValue" />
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
