<script setup lang="ts">
import { ref, watch } from 'vue';

import { MyProcessViewer } from '#/views/bpm/components/bpmn-process-designer/package';

defineOptions({ name: 'ProcessInstanceBpmnViewer' });

const props = withDefaults(
  defineProps<{
    bpmnXml?: string;
    loading?: boolean; // 是否加载中
    modelView?: Record<string, any>;
  }>(),
  {
    loading: false,
    modelView: () => ({}),
    bpmnXml: '',
  },
);

/** BPMN 流程图数据 */
const view = ref({
  bpmnXml: '',
});

/** 监听模型视图，同步流程图数据 */
watch(
  () => props.modelView,
  async (newModelView) => {
    if (newModelView) {
      view.value = {
        ...newModelView,
        bpmnXml: newModelView.bpmnXml || '',
      };
    }
  },
  { immediate: true },
);

/** 监听流程图 XML */
watch(
  () => props.bpmnXml,
  (value) => {
    view.value.bpmnXml = value || '';
  },
);
</script>

<template>
  <div
    v-loading="loading"
    class="h-full w-full overflow-auto rounded-lg border border-gray-200 bg-white p-4"
  >
    <MyProcessViewer
      key="processViewer"
      :xml="view.bpmnXml || ''"
      :view="view"
      class="h-full min-h-[500px] w-full"
    />
  </div>
</template>
