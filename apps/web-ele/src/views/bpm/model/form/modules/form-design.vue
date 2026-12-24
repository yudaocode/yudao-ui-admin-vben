<script lang="ts" setup>
import type { FormInstance, FormItemRule } from 'element-plus';

import type { BpmFormRespVO } from '#/api/bpm/form';

import { ref, watch } from 'vue';

import { BpmModelFormType, DICT_TYPE } from '@vben/constants';
import { getIntDictOptions } from '@vben/hooks';
import { IconifyIcon } from '@vben/icons';

import FormCreate from '@form-create/element-ui';
import {
  ElForm,
  ElFormItem,
  ElInput,
  ElOption,
  ElRadio,
  ElRadioGroup,
  ElSelect,
  ElTooltip,
} from 'element-plus';

import { getForm } from '#/api/bpm/form';
import { setPreviewConfAndFields } from '#/components/form-create';
import { useFormCreate } from '#/plugins/form-create';

type FormCreateRule = {
  [key: string]: unknown;
  props?: Record<string, unknown>;
};

defineProps<{
  formList: (BpmFormRespVO & { disabled?: boolean })[];
}>();

useFormCreate(); // 按需安装 form-create，需在渲染表单之前

const formRef = ref<FormInstance>();

const modelData = defineModel<any>();
const formPreview = ref({
  formData: {} as any,
  rule: [] as FormCreateRule[],
  option: {
    submitBtn: false,
    resetBtn: false,
    formData: {},
  },
}); // 表单预览数据

const rules: Record<string, FormItemRule[]> = {
  formType: [{ required: true, message: '表单类型不能为空', trigger: 'blur' }],
  formId: [{ required: true, message: '流程表单不能为空', trigger: 'blur' }],
  formCustomCreatePath: [
    { required: true, message: '表单提交路由不能为空', trigger: 'blur' },
  ],
  formCustomViewPath: [
    { required: true, message: '表单查看地址不能为空', trigger: 'blur' },
  ],
};

watch(
  () => modelData.value.formId,
  async (newFormId) => {
    if (newFormId && modelData.value.formType === BpmModelFormType.NORMAL) {
      const data = await getForm(newFormId);
      setPreviewConfAndFields(formPreview.value, data.conf, data.fields);
      // 设置只读
      formPreview.value.rule.forEach((item) => {
        item.props = { ...item.props, disabled: true };
      });
    } else {
      formPreview.value.rule = [];
    }
  },
  { immediate: true },
);

/** 表单校验 */
async function validate() {
  await formRef.value?.validate();
}

defineExpose({ validate });
</script>
<template>
  <ElForm
    ref="formRef"
    :model="modelData"
    :rules="rules"
    label-width="120px"
    class="mt-5"
  >
    <ElFormItem label="表单类型" prop="formType" class="mb-5">
      <ElRadioGroup v-model="modelData.formType">
        <ElRadio
          v-for="(dict, index) in getIntDictOptions(
            DICT_TYPE.BPM_MODEL_FORM_TYPE,
          )"
          :key="index"
          :value="dict.value"
        >
          {{ dict.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem
      v-if="modelData.formType === BpmModelFormType.NORMAL"
      label="流程表单"
      prop="formId"
      class="mb-5"
    >
      <ElSelect v-model="modelData.formId" clearable>
        <ElOption
          v-for="form in formList"
          :key="form.id"
          :value="form.id!"
          :label="form.name"
          :disabled="form.disabled"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem
      v-if="modelData.formType === BpmModelFormType.CUSTOM"
      label="表单提交路由"
      prop="formCustomCreatePath"
      class="mb-5"
    >
      <div class="flex items-center">
        <ElInput
          v-model="modelData.formCustomCreatePath"
          placeholder="请输入表单提交路由"
        />
        <ElTooltip
          content="自定义表单的提交路径，使用 Vue 的路由地址，例如说: /bpm/oa/leave/create"
          placement="top"
        >
          <IconifyIcon
            icon="lucide:circle-help"
            class="ml-1 size-5 text-gray-900"
          />
        </ElTooltip>
      </div>
    </ElFormItem>
    <ElFormItem
      v-if="modelData.formType === BpmModelFormType.CUSTOM"
      label="表单查看地址"
      prop="formCustomViewPath"
      class="mb-5"
    >
      <div class="flex items-center">
        <ElInput
          v-model="modelData.formCustomViewPath"
          placeholder="请输入表单查看的组件地址"
        />
        <ElTooltip
          content="自定义表单的查看组件地址，使用 Vue 的组件地址，例如说：/bpm/oa/leave/detail.vue"
          placement="top"
        >
          <IconifyIcon
            icon="lucide:circle-help"
            class="ml-1 size-5 text-gray-900"
          />
        </ElTooltip>
      </div>
    </ElFormItem>
    <!-- 表单预览 -->
    <div
      v-if="
        modelData.formType === BpmModelFormType.NORMAL &&
        modelData.formId &&
        formPreview.rule.length > 0
      "
      class="mb-5 mt-7 rounded-sm border border-solid border-gray-200 p-5"
    >
      <div class="mb-4 flex items-center">
        <div class="mr-2 h-4 w-1 bg-blue-500"></div>
        <span class="text-base font-bold">表单预览</span>
      </div>
      <FormCreate
        v-model:api="formPreview.formData"
        :rule="formPreview.rule"
        :option="formPreview.option"
      />
    </div>
  </ElForm>
</template>
