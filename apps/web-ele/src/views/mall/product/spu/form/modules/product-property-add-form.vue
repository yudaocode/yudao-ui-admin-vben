<!-- 商品发布 - 库存价格 - 添加属性 -->
<script lang="ts" setup>
import type { VbenFormSchema } from '#/adapter/form';
import type { ProductPropertyRespVO } from '#/api/mall/product/property';

import { ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import {
  createProperty,
  getSimplePropertyList,
} from '#/api/mall/product/property';
import { $t } from '#/locales';

defineOptions({ name: 'ProductPropertyAddForm' });

const props = withDefaults(
  defineProps<{
    propertyList?: unknown[];
  }>(),
  {
    propertyList: () => [],
  },
);

const emit = defineEmits<{
  success: [];
}>();

const attributeList = ref<any[]>([]); // 商品属性列表
const attributeOptions = ref<ProductPropertyRespVO[]>([]); // 商品属性名称下拉框

watch(
  () => props.propertyList,
  (data) => {
    if (!data) {
      return;
    }
    attributeList.value = data as any[];
  },
  {
    deep: true,
    immediate: true,
  },
);

const formSchema: VbenFormSchema[] = [
  {
    fieldName: 'name',
    label: '属性名称',
    component: 'ApiSelect',
    componentProps: {
      api: async () => {
        const data = await getSimplePropertyList();
        attributeOptions.value = data;
        return data.map((item: ProductPropertyRespVO) => ({
          label: item.name,
          value: item.name,
        }));
      },
      filterable: true,
      allowCreate: true,
      placeholder: '请选择属性名称。如果不存在，可手动输入选择',
      multiple: true,
      clearable: true,
    },
    rules: 'required',
  },
];

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 'auto',
  },
  layout: 'horizontal',
  schema: formSchema,
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal({
  destroyOnClose: true,
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      const values = await formApi.getValues();
      // name 为数组，遍历数组，进行重复添加校验
      const names = values.name;
      for (const name of names) {
        // 重复添加校验
        for (const attrItem of attributeList.value) {
          if (attrItem.name === name) {
            ElMessage.error('该属性已存在，请勿重复添加');
            return;
          }
        }
      }

      for (const name of names) {
        const existProperty = attributeOptions.value.find(
          (item: ProductPropertyRespVO) => item.name === name,
        );
        if (existProperty) {
          // 情况一：如果属性已存在，则直接使用并结束
          attributeList.value.push({
            id: existProperty.id,
            name,
            values: [],
          });
        } else {
          // 情况二：如果是不存在的属性，则需要执行新增
          const propertyId = await createProperty({ name });
          attributeList.value.push({
            id: propertyId,
            name,
            values: [],
          });
        }
      }
      ElMessage.success($t('ui.actionMessage.operationSuccess'));
      await modalApi.close();
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
});
</script>

<template>
  <Modal title="添加商品属性">
    <Form />
  </Modal>
</template>
