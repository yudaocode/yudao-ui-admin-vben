<script lang="ts" setup>
import type { DataNode } from 'ant-design-vue/es/tree';

import type { DeptSimpleRespVO } from '#/api/system/dept';

import { ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { handleTree } from '@vben/utils';

import { Card, Col, Row, Tree } from 'ant-design-vue';

import { getSimpleDeptList } from '#/api/system/dept';

defineOptions({ name: 'DeptSelectModal' });

const props = withDefaults(
  defineProps<{
    cancelText?: string; // 取消按钮文本
    checkStrictly?: boolean; // checkable 状态下节点选择完全受控
    confirmText?: string; // 确认按钮文本
    multiple?: boolean; // 是否支持多选
    title?: string; // 标题
  }>(),
  {
    cancelText: '取消',
    checkStrictly: false,
    confirmText: '确认',
    multiple: true,
    title: '部门选择',
  },
);

const emit = defineEmits<{
  confirm: [deptList: DeptSimpleRespVO[]];
}>();

type checkedKeys = number[] | { checked: number[]; halfChecked: number[] };
const deptTree = ref<DataNode[]>([]); // 部门树形结构
const selectedDeptIds = ref<checkedKeys>([]); // 选中的部门 ID 列表
const deptData = ref<DeptSimpleRespVO[]>([]); // 部门数据

/** 由精简列表构建的部门树节点 */
interface DeptTreeNode extends DeptSimpleRespVO {
  children?: DeptTreeNode[];
}

function buildDeptTreeNode(dept: DeptTreeNode): DataNode {
  return {
    ...dept,
    key: dept.id ?? dept.name,
    title: dept.name,
    children: dept.children?.map(buildDeptTreeNode),
  };
}

const [Modal, modalApi] = useVbenModal<{ selectedList?: DeptSimpleRespVO[] }>(
  {
    async onConfirm() {
      // 获取选中的部门 ID
      const selectedIds: number[] = Array.isArray(selectedDeptIds.value)
        ? selectedDeptIds.value
        : selectedDeptIds.value.checked || [];
      const deptArray = deptData.value.filter((dept) =>
        selectedIds.includes(dept.id!),
      );
      emit('confirm', deptArray);
      // 关闭并提示
      await modalApi.close();
    },
    async onOpenChange(isOpen: boolean) {
      if (!isOpen) {
        deptTree.value = [];
        selectedDeptIds.value = [];
        return;
      }
      // 加载数据
      const data = modalApi.getData();
      if (!data) {
        return;
      }
      modalApi.lock();
      try {
        deptData.value = await getSimpleDeptList();
        deptTree.value = handleTree(deptData.value).map((node) =>
          buildDeptTreeNode(node),
        );
        // // 设置已选择的部门
        if (data.selectedList?.length) {
          const selectedIds = data.selectedList
            .map((dept: DeptSimpleRespVO) => dept.id)
            .filter((id): id is number => id !== undefined);
          selectedDeptIds.value = props.checkStrictly
            ? {
                checked: selectedIds,
                halfChecked: [],
              }
            : selectedIds;
        }
      } finally {
        modalApi.unlock();
      }
    },
    destroyOnClose: true,
  },
);

/** 处理选中状态变化 */
function handleCheck() {
  if (!props.multiple) {
    // 单选模式下，只保留最后选择的节点
    if (Array.isArray(selectedDeptIds.value)) {
      const lastSelectedId =
        selectedDeptIds.value[selectedDeptIds.value.length - 1];
      if (lastSelectedId) {
        selectedDeptIds.value = [lastSelectedId];
      }
    } else {
      // checkStrictly 为 true 时，selectedDeptIds 是一个对象
      const checked = selectedDeptIds.value.checked || [];
      if (checked.length > 0) {
        const lastSelectedId = checked[checked.length - 1];
        selectedDeptIds.value = {
          checked: [lastSelectedId!],
          halfChecked: [],
        };
      }
    }
  }
}
</script>
<template>
  <Modal :title="title" key="dept-select-modal" class="w-2/5">
    <Row class="h-full">
      <Col :span="24">
        <Card class="h-full">
          <Tree
            :tree-data="deptTree"
            v-if="deptTree.length > 0"
            v-model:checked-keys="selectedDeptIds"
            :checkable="true"
            :check-strictly="checkStrictly"
            :field-names="{ title: 'name', key: 'id' }"
            :default-expand-all="true"
            @check="handleCheck"
          />
        </Card>
      </Col>
    </Row>
  </Modal>
</template>
