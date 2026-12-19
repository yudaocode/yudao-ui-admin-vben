<!-- 示例分类新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import type { Demo02CategorySaveReqVO } from '#/api/infra/demo/demo02';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { handleTree } from '@vben/utils';

import { Form, Input, message, TreeSelect } from 'ant-design-vue';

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
const rules: Record<string, Rule[]> = {
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  parentId: [{ required: true, message: '父级编号不能为空', trigger: 'blur' }],
};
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
    await formRef.value?.validate();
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
      message.success($t('ui.actionMessage.operationSuccess'));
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
    <Form
      ref="formRef"
      :model="formData"
      :rules="rules"
      :label-col="{ span: 5 }"
      :wrapper-col="{ span: 18 }"
    >
      <Form.Item label="名字" name="name">
        <Input v-model:value="formData.name" placeholder="请输入名字" />
      </Form.Item>
      <Form.Item label="父级编号" name="parentId">
        <TreeSelect
          v-model:value="formData.parentId"
          :tree-data="demo02CategoryTree"
          :field-names="{
            label: 'name',
            value: 'id',
            children: 'children',
          }"
          checkable
          tree-default-expand-all
          placeholder="请选择父级编号"
        />
      </Form.Item>
    </Form>
  </Modal>
</template>
