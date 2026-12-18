<script lang="ts" setup>
import type { DeptSimpleRespVO } from '#/api/system/dept';

import { computed, nextTick, ref, watch } from 'vue';

import { useVbenModal } from '@vben/common-ui';
import { handleTree } from '@vben/utils';

import { ElCard, ElCol, ElRow, ElTree } from 'element-plus';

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

const deptTree = ref<any[]>([]);
const selectedDeptIds = ref<number[]>([]);
const deptData = ref<DeptSimpleRespVO[]>([]);
const treeRef = ref<InstanceType<typeof ElTree>>();
const treeCheckStrictly = computed(
  () => props.checkStrictly || !props.multiple,
); // 单选强制父子不联动

const [Modal, modalApi] = useVbenModal<{ deptIds?: number[] }>({
  async onConfirm() {
    const deptArray = deptData.value.filter((dept) =>
      selectedDeptIds.value.includes(dept.id!),
    );
    emit('confirm', deptArray);
    await modalApi.close();
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      deptTree.value = [];
      selectedDeptIds.value = [];
      return;
    }
    const deptIds = modalApi.getData()?.deptIds ?? [];
    modalApi.lock();
    try {
      deptData.value = await getSimpleDeptList();
      // handleTree 会给节点挂 children，用副本构树，confirm 回传的仍是原始精简部门
      deptTree.value = handleTree(deptData.value.map((dept) => ({ ...dept })));
      // 等树渲染后再设置已选择的部门；单选只取第一个
      if (deptIds.length > 0) {
        await nextTick();
        if (!treeRef.value) {
          return;
        }
        treeRef.value.setCheckedKeys(
          props.multiple ? deptIds : deptIds.slice(0, 1),
        );
        selectedDeptIds.value = treeRef.value
          .getCheckedKeys()
          .filter((key): key is number => typeof key === 'number'); // node-key 为数字编号
      }
    } finally {
      modalApi.unlock();
    }
  },
  destroyOnClose: true,
});

/** 处理勾选：多选取全部勾选；单选只认本次点击的节点，勾上即只留它，取消即清空 */
function handleCheck(
  dept: DeptSimpleRespVO,
  { checkedKeys }: { checkedKeys: (number | string)[] },
) {
  if (props.multiple) {
    selectedDeptIds.value = checkedKeys as number[]; // node-key 为数字编号
    return;
  }
  selectedDeptIds.value = checkedKeys.includes(dept.id) ? [dept.id] : [];
  treeRef.value?.setCheckedKeys(selectedDeptIds.value);
}

/** 未勾选部门时禁用确认 */
watch(
  selectedDeptIds,
  (ids) => modalApi.setState({ confirmDisabled: ids.length === 0 }),
  { immediate: true },
);
</script>
<template>
  <Modal title="部门选择" key="dept-select-modal" class="w-3/5">
    <ElRow class="h-full">
      <ElCol :span="24">
        <ElCard class="h-full">
          <ElTree
            v-if="deptTree.length > 0"
            ref="treeRef"
            :data="deptTree"
            :props="{ label: 'name', children: 'children' }"
            :check-strictly="treeCheckStrictly"
            :default-expand-all="true"
            show-checkbox
            check-on-click-node
            node-key="id"
            @check="handleCheck"
          />
        </ElCard>
      </ElCol>
    </ElRow>
  </Modal>
</template>
