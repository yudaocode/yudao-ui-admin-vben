<script lang="ts" setup>
import type { PropType } from 'vue';

import { computed, ref } from 'vue';

import {
  Icon,
  nameMap,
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

defineOptions({ name: 'CustomNameComponents' });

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

/** 表格列：国家、别名、操作 */
const columns = [
  { title: '国家', dataIndex: 'country', align: 'center' as const },
  { title: '别名', dataIndex: 'name', align: 'center' as const },
  { title: '操作', key: 'action', align: 'center' as const, width: 100 },
];

const countryOptions = computed(() =>
  Object.values(nameMap).map((item) => ({
    label: item as string,
    value: item as string,
  })),
); // 国家下拉选项

const country = ref('');
const name = ref('');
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
  country.value = '';
  name.value = '';
}

/** 新增 */
function handleAddClick() {
  country.value = '';
  name.value = '';
  flag.value = true;
  dialogVisible.value = true;
}

/** 确定 */
function handleSaveClick() {
  if (flag.value) {
    // 新增
    props.formData!.push({ country: country.value, name: name.value });
  } else {
    // 编辑
    props.formData![indexEditor.value].country = country.value;
    props.formData![indexEditor.value].name = name.value;
  }
  dialogVisible.value = false;
  emitFormData();
}

/** 编辑 */
function handleEditorClick(index: number, row: any) {
  flag.value = false;
  country.value = row.country;
  name.value = row.name;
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
        <template v-if="column.key === 'action'">
          <Button
            class="!px-0"
            size="small"
            type="link"
            @click="handleEditorClick(index, record)"
          >
            编辑
          </Button>
          <span class="mx-[8px] text-[#3f5673]">|</span>
          <Button
            class="!px-0"
            danger
            size="small"
            type="link"
            @click="handleDeleteClick(index)"
          >
            删除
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
        <FormItem label="国家">
          <Select
            class="!w-[200px]"
            :options="countryOptions"
            placeholder="请选择国家"
            :value="country || undefined"
            @change="(val: any) => (country = val ?? '')"
          />
        </FormItem>
        <FormItem label="别名">
          <Input
            v-model:value="name"
            allow-clear
            class="!w-[200px]"
            placeholder="请输入别名"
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
