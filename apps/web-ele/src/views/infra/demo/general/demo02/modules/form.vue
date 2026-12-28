<!-- 示例分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus';

import type { Demo02CategorySaveReqVO } from '#/api/infra/demo/demo02';

import { computed, reactive, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { handleTree } from '@vben/utils';

import {
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElTreeSelect,
} from 'element-plus';

import {
  createDemo02Category,
  getDemo02Category,
  getDemo02CategoryList,
  updateDemo02Category,
} from '#/api/infra/demo/demo02';
import { $t } from '#/locales';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}示例分类`);
const formRef = ref<FormInstance>();
const formData = ref<Partial<Demo02CategorySaveReqVO>>({
  id: undefined,
  name: undefined,
  parentId: undefined,
});
const rules = reactive<FormRules>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  parentId: [{ required: true, message: '父级编号不能为空', trigger: 'blur' }],
});
const demo02CategoryTree = ref<any[]>([]);

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    name: undefined,
    parentId: undefined,
  };
  formRef.value?.resetFields();
}

/** 加载上级示例分类的树 */
async function getDemo02CategoryTree() {
  demo02CategoryTree.value = [];
  const data = await getDemo02CategoryList({});
  // 虚拟根节点只有 id、name，不放进接口返回的列表类型
  demo02CategoryTree.value = handleTree([
    { id: 0, name: '顶级示例分类' },
    ...data,
  ]);
}

const [Modal, modalApi] = useVbenModal<{ id?: number; parentId?: number }>({
  async onConfirm() {
    // 校验表单
    const valid = await formRef.value?.validate(() => undefined);
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = formData.value as Demo02CategorySaveReqVO;
      await (formData.value?.id
        ? updateDemo02Category(data)
        : createDemo02Category(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      resetForm();
      return;
    }
    const data = modalApi.getData();
    if (!data?.id) {
      modalApi.lock();
      try {
        await getDemo02CategoryTree();
        // 新增下级时，预设上级示例分类
        if (data?.parentId !== undefined) {
          formData.value.parentId = data.parentId;
        }
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
      return;
    }
    formData.value = { id: data.id };
    modalApi.lock();
    try {
      const [detail] = await Promise.all([
        getDemo02Category(data.id),
        getDemo02CategoryTree(),
      ]);
      formData.value = detail;
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal :title="title">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="120px"
      label-position="right"
    >
      <ElFormItem label="名字" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入名字" />
      </ElFormItem>
      <ElFormItem label="父级编号" prop="parentId">
        <ElTreeSelect
          v-model="formData.parentId"
          :data="demo02CategoryTree"
          :props="{
            label: 'name',
            children: 'children',
          }"
          check-strictly
          node-key="id"
          default-expand-all
          placeholder="请选择父级编号"
        />
      </ElFormItem>
    </ElForm>
  </Modal>
</template>
