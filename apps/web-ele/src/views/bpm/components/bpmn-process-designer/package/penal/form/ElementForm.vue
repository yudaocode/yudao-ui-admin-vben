<script lang="ts" setup>
import { computed, inject, nextTick, onMounted, ref, toRaw, watch } from 'vue';

import { cloneDeep, parseId } from '@vben/utils';

import { ElForm, ElFormItem, ElOption, ElSelect } from 'element-plus';

import { getSimpleFormList } from '#/api/bpm/form';
import { buildStatusOptions } from '#/utils/format';

defineOptions({ name: 'ElementForm' });

const props = defineProps({
  id: {
    type: String,
    default: '',
  },
  type: {
    type: String,
    default: '',
  },
});
const prefix = inject('prefix');

const formKey = ref<number | string | undefined>(undefined);
const businessKey = ref('');
const fieldList = ref<any[]>([]);
const bpmnELement = ref();
const elExtensionElements = ref();
const formData = ref();

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any)?.bpmnInstances;
}

/** 加载元素的表单配置 */
function resetFormList() {
  bpmnELement.value = bpmnInstances().bpmnElement;
  formKey.value = bpmnELement.value.businessObject.formKey;
  // if (formKey.value?.length > 0) {
  //   formKey.value = parseInt(formKey.value)
  // }
  // 获取元素扩展属性 或者 创建扩展属性
  elExtensionElements.value =
    bpmnELement.value.businessObject.get('extensionElements') ||
    bpmnInstances().moddle.create('bpmn:ExtensionElements', { values: [] });
  // 获取元素表单配置 或者 创建新的表单配置
  formData.value =
    elExtensionElements.value.values.find(
      (ex: any) => ex.$type === `${prefix}:FormData`,
    ) || bpmnInstances().moddle.create(`${prefix}:FormData`, { fields: [] });

  // 业务标识 businessKey， 绑定在 formData 中
  businessKey.value = formData.value.businessKey;

  // 复制原始值，填充表格
  fieldList.value = cloneDeep(formData.value.fields || []);

  // 更新元素扩展属性，避免后续报错
  updateElementExtensions();
}

/** 更新表单标识 */
function updateElementFormKey() {
  bpmnInstances().modeling.updateProperties(toRaw(bpmnELement.value), {
    formKey: formKey.value,
  });
}

/** 更新业务标识 */
function _updateElementBusinessKey() {
  bpmnInstances().modeling.updateModdleProperties(
    toRaw(bpmnELement.value),
    formData.value,
    {
      businessKey: businessKey.value,
    },
  );
}

/** 更新元素扩展属性 */
function updateElementExtensions() {
  // 重新读取其它扩展配置，避免覆盖其它面板的修改
  const otherExtensions =
    bpmnELement.value.businessObject.extensionElements?.values?.filter(
      (ex: any) => ex.$type !== `${prefix}:FormData`,
    ) ?? [];
  // 更新回扩展元素
  const newElExtensionElements = bpmnInstances().moddle.create(
    `bpmn:ExtensionElements`,
    {
      values: [...otherExtensions, formData.value],
    },
  );
  // 更新到元素上
  bpmnInstances().modeling.updateProperties(toRaw(bpmnELement.value), {
    extensionElements: newElExtensionElements,
  });
}

const formList = ref<any[]>([]); // 流程表单的下拉框的数据
const formOptions = computed(() => {
  return buildStatusOptions(formList.value).map((form: any) => ({
    value: form.id,
    label: form.name,
    disabled: form.disabled,
  }));
});

watch(
  () => props.id,
  (val: any) => {
    val &&
      val.length > 0 &&
      nextTick(() => {
        resetFormList();
      });
  },
  { immediate: true },
);

/** 初始化 */
onMounted(async () => {
  formList.value = await getSimpleFormList();
  formKey.value = formKey.value ? parseId(formKey.value as string) : undefined;
});
</script>

<template>
  <div class="panel-tab__content">
    <ElForm label-width="80px">
      <ElFormItem label="流程表单">
        <ElSelect v-model="formKey" clearable @change="updateElementFormKey">
          <ElOption
            v-for="item in formOptions"
            :key="item.value"
            :value="item.value"
            :label="item.label"
            :disabled="item.disabled"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="业务标识">
        <ElSelect
          v-model="businessKey"
          @change="_updateElementBusinessKey"
          clearable
        >
          <ElOption
            v-for="i in fieldList"
            :key="i.id"
            :value="i.id"
            :label="i.label"
          />
          <ElOption value="" label="无" />
        </ElSelect>
      </ElFormItem>
    </ElForm>
  </div>
</template>
