<script lang="ts" setup>
import { nextTick, onBeforeUnmount, ref, toRaw, watch } from 'vue';

import { ElInput } from 'element-plus';

defineOptions({ name: 'ElementOtherConfig' });

const props = defineProps({
  id: {
    type: String,
    default: '',
  },
});

const documentation = ref('');
const bpmnElement = ref();

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as any).bpmnInstances;
}

/** 更新元素文档说明 */
function updateDocumentation() {
  (bpmnElement.value && bpmnElement.value.id === props.id) ||
    (bpmnElement.value = bpmnInstances().elementRegistry.get(props.id));
  const documentations = bpmnInstances().bpmnFactory.create(
    'bpmn:Documentation',
    {
      text: documentation.value,
    },
  );
  bpmnInstances().modeling.updateProperties(toRaw(bpmnElement.value), {
    documentation: [documentations],
  });
}

watch(
  () => props.id,
  (id) => {
    if (id && id.length > 0) {
      nextTick(() => {
        const documentations =
          bpmnInstances().bpmnElement.businessObject?.documentation;
        documentation.value =
          documentations && documentations.length > 0
            ? documentations[0].text
            : '';
      });
    } else {
      documentation.value = '';
    }
  },
  { immediate: true },
);

/** 卸载 */
onBeforeUnmount(() => {
  bpmnElement.value = null;
});
</script>

<template>
  <div class="px-2 py-2">
    <div class="flex items-start gap-2">
      <div class="w-20 pt-1 text-sm text-gray-700">元素文档：</div>
      <div class="flex-1">
        <ElInput
          type="textarea"
          v-model="documentation"
          :autosize="{ minRows: 2, maxRows: 4 }"
          @change="updateDocumentation"
          @blur="updateDocumentation"
        />
      </div>
    </div>
  </div>
</template>
