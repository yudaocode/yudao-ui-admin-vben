<!-- 广告魔方属性面板 -->
<script setup lang="ts">
import type { MagicCubeProperty } from './config';

import { ref } from 'vue';

import { useVModel } from '@vueuse/core';
import { Form, FormItem, Slider } from 'ant-design-vue';

import { ImageUpload as UploadImg } from '#/components/upload';
import AppLinkInput from '#/views/mall/promotion/diy/components/app-link-input/index.vue';
import MagicCubeEditor from '#/views/mall/promotion/diy/components/magic-cube-editor/index.vue';

import ComponentContainerProperty from '../../component-container-property.vue';

defineOptions({ name: 'MagicCubeProperty' });

const props = defineProps<{ modelValue: MagicCubeProperty }>();

const emit = defineEmits<{ 'update:modelValue': [value: MagicCubeProperty] }>();

const formData = useVModel(props, 'modelValue', emit);

const selectedHotAreaIndex = ref(-1);

/** 处理热区被选中事件 */
function handleHotAreaSelected(_: any, index: number) {
  selectedHotAreaIndex.value = index;
}
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <Form
      :model="formData"
      :label-col="{ style: { width: '80px' } }"
      label-align="right"
    >
      <p class="text-base font-bold">魔方设置：</p>
      <div class="flex flex-col gap-2 rounded-md p-4 shadow-lg">
        <p class="text-xs text-gray-500">每格尺寸 187 * 187</p>
        <MagicCubeEditor
          v-model="formData.list"
          :rows="4"
          :cols="4"
          @hot-area-selected="handleHotAreaSelected"
        />
        <template v-for="(hotArea, index) in formData.list" :key="index">
          <template v-if="selectedHotAreaIndex === index">
            <FormItem label="上传图片" :name="`list[${index}].imgUrl`">
              <UploadImg
                v-model="hotArea.imgUrl"
                height="80px"
                width="80px"
                :show-description="false"
              />
            </FormItem>
            <FormItem label="链接" :name="`list[${index}].url`">
              <AppLinkInput v-model="hotArea.url" />
            </FormItem>
          </template>
        </template>
      </div>
      <FormItem label="上圆角" name="borderRadiusTop">
        <Slider v-model:value="formData.borderRadiusTop" :max="100" :min="0" />
      </FormItem>
      <FormItem label="下圆角" name="borderRadiusBottom">
        <Slider
          v-model:value="formData.borderRadiusBottom"
          :max="100"
          :min="0"
        />
      </FormItem>
      <FormItem label="间隔" name="space">
        <Slider v-model:value="formData.space" :max="100" :min="0" />
      </FormItem>
    </Form>
  </ComponentContainerProperty>
</template>
