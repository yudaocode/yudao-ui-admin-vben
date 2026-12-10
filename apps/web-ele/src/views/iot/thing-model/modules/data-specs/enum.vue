<!-- dataType：enum 枚举类型 -->
<script lang="ts" setup>
import type { Ref } from 'vue';

import { IoTDataSpecsDataTypeEnum } from '@vben/constants';
import { isEmpty } from '@vben/utils';

import { useVModel } from '@vueuse/core';
import { ElButton, ElFormItem, ElInput, ElMessage } from 'element-plus';

import { buildIdentifierLikeNameValidator } from '#/api/iot/thing-model';

const props = defineProps<{ modelValue: any }>();
const emits = defineEmits<{ 'update:modelValue': [value: any] }>();
const dataSpecsList = useVModel(props, 'modelValue', emits) as Ref<any[]>;

const validateEnumName = buildIdentifierLikeNameValidator('枚举描述');

/** 添加枚举项 */
function handleAdd() {
  dataSpecsList.value.push({
    dataType: IoTDataSpecsDataTypeEnum.ENUM,
    name: '',
    value: '',
  } as any);
}

/** 移除枚举项 */
function handleRemove(index: number) {
  if (dataSpecsList.value.length === 1) {
    ElMessage.warning('至少需要一个枚举项');
    return;
  }
  dataSpecsList.value.splice(index, 1);
}

/** 校验单项枚举值：必填、数字、不重复 */
function validateEnumValue(_rule: any, value: any) {
  if (isEmpty(value)) {
    return Promise.reject(new Error('枚举值不能为空'));
  }
  if (Number.isNaN(Number(value))) {
    return Promise.reject(new Error('枚举值必须是数字'));
  }
  const sameCount = dataSpecsList.value.filter(
    (it) => it.value === value,
  ).length;
  if (sameCount > 1) {
    return Promise.reject(new Error('枚举值不能重复'));
  }
  return Promise.resolve();
}

/** 校验整个枚举列表：非空、无空项、无非法数字、无重复 */
function validateEnumList(_rule: any, _value: any) {
  if (isEmpty(dataSpecsList.value)) {
    return Promise.reject(new Error('请至少添加一个枚举项'));
  }
  const hasEmpty = dataSpecsList.value.some(
    (item) => isEmpty(item.value) || isEmpty(item.name),
  );
  if (hasEmpty) {
    return Promise.reject(new Error('存在未填写的枚举值或描述'));
  }
  const hasInvalidNumber = dataSpecsList.value.some((item) =>
    Number.isNaN(Number(item.value)),
  );
  if (hasInvalidNumber) {
    return Promise.reject(new Error('存在非数字的枚举值'));
  }
  const values = dataSpecsList.value.map((item) => item.value);
  if (new Set(values).size !== values.length) {
    return Promise.reject(new Error('存在重复的枚举值'));
  }
  return Promise.resolve();
}
</script>

<template>
  <ElFormItem
    :rules="[{ asyncValidator: validateEnumList, trigger: 'change' }]"
    label="枚举项"
  >
    <div class="flex flex-col">
      <div class="flex items-center">
        <span class="flex-1"> 参数值 </span>
        <span class="flex-1"> 参数描述 </span>
      </div>
      <div
        v-for="(item, index) in dataSpecsList"
        :key="index"
        class="mb-[5px] flex items-center justify-between"
      >
        <ElFormItem
          :prop="`property.dataSpecsList.${index}.value`"
          :rules="[
            { required: true, message: '枚举值不能为空', trigger: 'blur' },
            { asyncValidator: validateEnumValue, trigger: 'blur' },
          ]"
          class="mb-0 flex-1"
        >
          <ElInput v-model="item.value" placeholder="请输入枚举值，如「0」" />
        </ElFormItem>
        <span class="mx-2">~</span>
        <ElFormItem
          :prop="`property.dataSpecsList.${index}.name`"
          :rules="[
            { required: true, message: '枚举描述不能为空', trigger: 'blur' },
            { asyncValidator: validateEnumName, trigger: 'blur' },
          ]"
          class="mb-0 flex-1"
        >
          <ElInput v-model="item.name" placeholder="对该枚举项的描述" />
        </ElFormItem>
        <ElButton
          class="ml-2.5"
          link
          type="primary"
          @click="handleRemove(index)"
        >
          删除
        </ElButton>
      </div>
      <ElButton link type="primary" @click="handleAdd">+ 添加枚举项</ElButton>
    </div>
  </ElFormItem>
</template>

<style lang="scss" scoped>
:deep(.el-form-item) {
  .el-form-item {
    margin-bottom: 0;
  }
}
</style>
