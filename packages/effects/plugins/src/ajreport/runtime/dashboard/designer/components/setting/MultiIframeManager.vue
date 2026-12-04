<script lang="ts" setup>
import type { PropType } from 'vue';

import { ref } from 'vue';

import {
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInput,
  ElTable,
  ElTableColumn,
  ElTooltip,
} from 'element-plus';

import Icon from '../../../shims/Icon.vue';
import { useMessage } from '../../../shims/message';

defineOptions({ name: 'MultiIframeManager' });

const props = defineProps({
  formData: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
});
const emit = defineEmits(['update:formData', 'change']);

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
    <ElButton type="primary" size="small" plain @click="handleAddClick">
      <Icon icon="ep:plus" />
      新增地址
    </ElButton>
    <ElTable :data="formData" class="w-full">
      <ElTableColumn prop="name" label="名称" width="80">
        <template #default="scope">
          <span>{{ scope.row.name || `地址${scope.$index + 1}` }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn prop="url" label="地址" show-overflow-tooltip>
        <template #default="scope">
          <ElTooltip :content="scope.row.url" placement="top">
            <span class="inline-block max-w-[150px] truncate">{{
              scope.row.url
            }}</span>
          </ElTooltip>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="150" align="center">
        <template #default="scope">
          <span
            class="mx-[5px] cursor-pointer text-[12px] text-[#409eff]"
            @click="handleEditorClick(scope.$index, scope.row)"
          >
            <Icon icon="ep:edit" /> 编辑
          </span>
          <span
            class="mx-[5px] cursor-pointer text-[12px] text-[#f56c6c]"
            @click="handleDeleteClick(scope.$index)"
          >
            <Icon icon="ep:delete" /> 删除
          </span>
        </template>
      </ElTableColumn>
    </ElTable>

    <ElDialog
      :title="isAddFlag ? '新增iframe地址' : '修改iframe地址'"
      v-model="dialogVisible"
      width="30%"
      :before-close="handleClose"
    >
      <ElForm :model="iframeForm" label-width="80px" @submit.prevent>
        <ElFormItem label="名称">
          <ElInput
            v-model="iframeForm.name"
            size="small"
            placeholder="给iframe地址一个名称"
          />
        </ElFormItem>
        <ElFormItem label="地址" required>
          <ElInput
            v-model="iframeForm.url"
            size="small"
            placeholder="请输入iframe地址"
          />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <span class="dialog-footer">
          <ElButton size="small" @click="handleClose">取 消</ElButton>
          <ElButton size="small" type="primary" @click="handleSaveClick">
            确 定
          </ElButton>
        </span>
      </template>
    </ElDialog>
  </div>
</template>
