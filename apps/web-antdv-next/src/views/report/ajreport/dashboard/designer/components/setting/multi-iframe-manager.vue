<script lang="ts" setup>
import type { PropType } from 'vue';

import { ref } from 'vue';

import {
  Icon,
  useMessage,
} from '@vben/plugins/ajreport/dashboard/designer-shared';

import {
  Button,
  Form,
  FormItem,
  Input,
  Modal,
  Table,
  Tooltip,
} from 'antdv-next';

defineOptions({ name: 'MultiIframeManager' });

const props = defineProps({
  formData: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
});
const emit = defineEmits(['update:formData', 'change']);

/** 表格列：名称、地址、操作 */
const columns = [
  { title: '名称', key: 'name', width: 80 },
  { title: '地址', key: 'url' },
  { title: '操作', key: 'action', width: 150, align: 'center' as const },
];

const message = useMessage();
const isAddFlag = ref(true); // true 新增， false 编辑
const indexEditor = ref(-1); // 编辑第几个数据
const iframeForm = ref({
  name: '',
  url: '',
});
const dialogVisible = ref(false); // 显示弹窗

/** 回传修改后的数组 */
const emitFormData = (list: any[]) => {
  emit('update:formData', list);
  emit('change', list);
};

/** 重置表单 */
const resetForm = () => {
  iframeForm.value = {
    name: '',
    url: '',
  };
};

/** 弹出框关闭 */
const handleClose = () => {
  dialogVisible.value = false;
  resetForm();
};

/** 新增按钮 */
const handleAddClick = () => {
  resetForm();
  isAddFlag.value = true;
  dialogVisible.value = true;
};

/** 修改按钮 */
const handleEditorClick = (index: number, row: any) => {
  isAddFlag.value = false;
  iframeForm.value = JSON.parse(JSON.stringify(row));
  dialogVisible.value = true;
  indexEditor.value = index;
};

/** 删除 */
const handleDeleteClick = async (index: number) => {
  try {
    await message.confirm('确定要删除该地址吗?', '提示');
  } catch {
    return;
  }
  emitFormData(props.formData.filter((_item, i) => i !== index));
  message.success('删除成功!');
};

/** 确定 */
const handleSaveClick = () => {
  if (!iframeForm.value.url) {
    message.error('请输入iframe地址');
    return;
  }

  const obj = JSON.parse(JSON.stringify(iframeForm.value));
  // 如果没有设置名称，则使用默认名称
  if (!obj.name) {
    obj.name = isAddFlag.value
      ? `地址${props.formData.length + 1}`
      : `地址${indexEditor.value + 1}`;
  }

  const list = [...props.formData];
  if (isAddFlag.value) {
    // 新增
    list.push(obj);
  } else {
    // 编辑
    list[indexEditor.value] = obj;
  }
  dialogVisible.value = false;
  emitFormData(list);
  resetForm();
};
</script>

<template>
  <div class="mb-[20px]">
    <Button type="primary" size="small" ghost @click="handleAddClick">
      <Icon icon="ep:plus" />
      新增地址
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
        <template v-if="column.key === 'name'">
          <span>{{ record.name || `地址${index + 1}` }}</span>
        </template>
        <template v-else-if="column.key === 'url'">
          <Tooltip placement="top" :title="record.url">
            <span class="inline-block max-w-[150px] truncate">
              {{ record.url }}
            </span>
          </Tooltip>
        </template>
        <template v-else-if="column.key === 'action'">
          <span
            class="mx-[5px] cursor-pointer text-[12px] text-[#409eff]"
            @click="handleEditorClick(index, record)"
          >
            <Icon icon="ep:edit" /> 编辑
          </span>
          <span
            class="mx-[5px] cursor-pointer text-[12px] text-[#f56c6c]"
            @click="handleDeleteClick(index)"
          >
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </template>
    </Table>

    <Modal
      v-model:open="dialogVisible"
      :title="isAddFlag ? '新增iframe地址' : '修改iframe地址'"
      width="30%"
      wrap-class-name="aj-dashboard-designer-modal"
      @cancel="handleClose"
    >
      <Form
        :label-col="{ style: { width: '80px' } }"
        :model="iframeForm"
        @submit.prevent
      >
        <FormItem label="名称">
          <Input
            v-model:value="iframeForm.name"
            allow-clear
            placeholder="给iframe地址一个名称"
          />
        </FormItem>
        <FormItem label="地址" required>
          <Input
            v-model:value="iframeForm.url"
            allow-clear
            placeholder="请输入iframe地址"
          />
        </FormItem>
      </Form>
      <template #footer>
        <Button size="small" @click="handleClose">取 消</Button>
        <Button size="small" type="primary" @click="handleSaveClick">
          确 定
        </Button>
      </template>
    </Modal>
  </div>
</template>
