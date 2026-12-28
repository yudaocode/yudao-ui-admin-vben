<!-- AI 工作流：基本信息步骤 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus';

import { ref } from 'vue';

import { DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';

import { ElForm, ElFormItem, ElInput, ElOption, ElSelect } from 'element-plus';

defineOptions({ name: 'AiWorkflowBasicInfo' });

const modelData = defineModel<any>(); // 工作流表单
const formRef = ref<FormInstance>(); // 表单引用
const rules: FormRules = {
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
  <ElForm
    ref="formRef"
    :model="modelData"
    :rules="rules"
    label-width="100px"
    class="mt-5"
  >
    <ElFormItem label="流程标识" prop="code">
      <ElInput
        v-model="modelData.code"
        clearable
        placeholder="请输入流程标识"
      />
    </ElFormItem>
    <ElFormItem label="流程名称" prop="name">
      <ElInput
        v-model="modelData.name"
        clearable
        placeholder="请输入流程名称"
      />
    </ElFormItem>
    <ElFormItem label="状态" prop="status">
      <ElSelect
        v-model="modelData.status"
        class="w-full"
        placeholder="请选择状态"
      >
        <ElOption
          v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="备注" prop="remark">
      <ElInput
        v-model="modelData.remark"
        :rows="2"
        clearable
        placeholder="请输入备注"
        type="textarea"
      />
    </ElFormItem>
  </ElForm>
</template>
