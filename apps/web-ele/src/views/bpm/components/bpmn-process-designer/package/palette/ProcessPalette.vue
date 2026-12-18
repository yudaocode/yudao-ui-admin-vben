<script lang="ts" setup>
import { ElButton } from 'element-plus';

defineOptions({ name: 'MyProcessPalette' });

/** 获取全局 BPMN 设计器实例 */
function bpmnInstances() {
  return (window as typeof window & { bpmnInstances?: any }).bpmnInstances;
}

/** 从面板拖拽创建任务节点 */
function addTask(event: MouseEvent, options: any = {}) {
  const ElementFactory = bpmnInstances().elementFactory;
  const create = bpmnInstances().modeler.get('create');

  const shape = ElementFactory.createShape(
    Object.assign({ type: 'bpmn:UserTask' }, options),
  );

  if (options) {
    shape.businessObject.di.isExpanded = options.isExpanded;
  }
  create.start(event, shape);
}
</script>

<template>
  <div class="my-process-palette p-20 pt-80">
    <ElButton type="primary" @click="addTask" @mousedown="addTask">
      测试任务
    </ElButton>
    <div class="mt-4" id="palette-container">1</div>
  </div>
</template>
