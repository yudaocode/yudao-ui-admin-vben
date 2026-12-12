<script lang="ts" setup>
import type { TreeDataNode as DataNode } from 'antdv-next';

import type { DeptSimpleRespVO } from '#/api/system/dept';

import { computed, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { handleTree } from '@vben/utils';

import { Card, Col, Row, Tree } from 'antdv-next';

import { getSimpleDeptList } from '#/api/system/dept';

defineOptions({ name: 'DeptSelectModal' });

const props = withDefaults(
  defineProps<{
    checkStrictly?: boolean; // 父子节点勾选是否互不关联
    multiple?: boolean; // 是否支持多选
  }>(),
  {
    checkStrictly: true,
    multiple: true,
  },
);

const emit = defineEmits<{
  confirm: [deptList: DeptSimpleRespVO[]];
}>();

type checkedKeys = number[] | { checked: number[]; halfChecked: number[] };
const deptTree = ref<DataNode[]>([]);
const selectedDeptIds = ref<checkedKeys>([]);
const deptData = ref<DeptSimpleRespVO[]>([]);
const checkedDeptIds = computed(() =>
  Array.isArray(selectedDeptIds.value)
    ? selectedDeptIds.value
    : selectedDeptIds.value.checked || [],
); // checkStrictly 时 Tree 回传 { checked, halfChecked }，这里统一取勾选编号
const treeCheckStrictly = computed(
  () => props.checkStrictly || !props.multiple,
); // 单选强制父子不联动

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

const [Modal, modalApi] = useVbenModal<{ deptIds?: number[] }>({
  async onConfirm() {
    const deptArray = deptData.value.filter((dept) =>
      checkedDeptIds.value.includes(dept.id!),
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
    const deptIds = modalApi.getData()?.deptIds ?? [];
    modalApi.lock();
    try {
      deptData.value = await getSimpleDeptList();
      // handleTree 会给节点挂 children，用副本构树，confirm 回传的仍是原始精简部门
      deptTree.value = handleTree(
        deptData.value.map((dept) => ({ ...dept })),
      ).map((node) => buildDeptTreeNode(node));
      // 设置已选择的部门；单选只取第一个
      const checkedIds = props.multiple ? deptIds : deptIds.slice(0, 1);
      selectedDeptIds.value = treeCheckStrictly.value
        ? { checked: checkedIds, halfChecked: [] }
        : checkedIds;
    } finally {
      modalApi.unlock();
    }
  },
  destroyOnClose: true,
});

/** 处理勾选：单选只认本次点击的节点，勾上即只留它，取消即清空 */
function handleCheck(
  _checkedKeys: unknown,
  info: { checked: boolean; node: { key: number | string } },
) {
  if (props.multiple) {
    return;
  }
  selectedDeptIds.value = {
    checked: info.checked ? [info.node.key as number] : [],
    halfChecked: [],
  };
}

/** 未勾选部门时禁用确认 */
watch(
  checkedDeptIds,
  (ids) => modalApi.setState({ confirmDisabled: ids.length === 0 }),
  { immediate: true },
);
</script>
<template>
  <Modal title="部门选择" key="dept-select-modal" class="w-2/5">
    <Row class="h-full">
      <Col :span="24">
        <Card class="h-full">
          <Tree
            :tree-data="deptTree"
            v-if="deptTree.length > 0"
            v-model:checked-keys="selectedDeptIds"
            :checkable="true"
            :check-strictly="treeCheckStrictly"
            :field-names="{ title: 'name', key: 'id' }"
            :default-expand-all="true"
            @check="handleCheck"
          />
        </Card>
      </Col>
    </Row>
  </Modal>
</template>
