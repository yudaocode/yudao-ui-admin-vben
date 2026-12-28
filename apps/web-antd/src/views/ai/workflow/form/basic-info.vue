<!-- AI 工作流：基本信息步骤 -->
<script lang="ts" setup>
import type { FormInstance } from 'ant-design-vue';
import type { Rule } from 'ant-design-vue/es/form';

import { ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { Form, Input, Select } from 'ant-design-vue';

defineOptions({ name: 'AiWorkflowBasicInfo' });

const modelData = defineModel<any>(); // 工作流表单
const formRef = ref<FormInstance>(); // 表单引用
const rules: Record<string, Rule[]> = {
  code: [{ required: true, message: '流程标识不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '流程名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }],
};

/** 表单校验：未通过时抛出异常 */
async function validate() {
  await formRef.value!.validate();
}

defineExpose({ validate });
</script>

<template>
  <Form
    ref="formRef"
    :model="modelData"
    :rules="rules"
    :label-col="{ span: 4 }"
    :wrapper-col="{ span: 20 }"
    class="mt-5"
  >
    <Form.Item label="流程标识" name="code">
      <Input
        v-model:value="modelData.code"
        allow-clear
        placeholder="请输入流程标识"
      />
    </Form.Item>
    <Form.Item label="流程名称" name="name">
      <Input
        v-model:value="modelData.name"
        allow-clear
        placeholder="请输入流程名称"
      />
    </Form.Item>
    <Form.Item label="状态" name="status">
      <Select
        v-model:value="modelData.status"
        :options="getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
        placeholder="请选择状态"
      />
    </Form.Item>
    <Form.Item label="备注" name="remark">
      <Input.TextArea
        v-model:value="modelData.remark"
        :rows="2"
        allow-clear
        placeholder="请输入备注"
      />
    </Form.Item>
  </Form>
</template>
