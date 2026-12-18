<!-- 租户套餐新增和编辑表单 -->
<script lang="ts" setup>
import type { MenuSimpleRespVO } from '#/api/system/menu';
import type {
  TenantPackageRespVO,
  TenantPackageSaveReqVO,
} from '#/api/system/tenant/package';

import { computed, nextTick, ref } from 'vue';

import { Tree, useVbenModal } from '@vben/common-ui';
import {
  getTreeCheckedValues,
  getTreeValuesWithAncestors,
  handleTree,
} from '@vben/utils';

import { Checkbox, message, Spin } from 'ant-design-vue';

import { useVbenForm } from '#/adapter/form';
import { getSimpleMenuList } from '#/api/system/menu';
import {
  createTenantPackage,
  getTenantPackage,
  updateTenantPackage,
} from '#/api/system/tenant/package';
import { $t } from '#/locales';

import { useFormSchema } from '../data';

const emit = defineEmits<{ success: [] }>();

const title = computed(() => `${formData.value?.id ? '编辑' : '新增'}租户套餐`);
const formData = ref<Partial<TenantPackageRespVO>>();
const menuTree = ref<MenuSimpleRespVO[]>([]);
const menuLoading = ref(false);
const isAllSelected = ref(false);
const isExpanded = ref(false);
const menuTreeRef = ref<InstanceType<typeof Tree>>();

const [Form, formApi] = useVbenForm<TenantPackageSaveReqVO>({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useFormSchema(),
  showDefaultActions: false,
});

const [Modal, modalApi] = useVbenModal<{ id?: number }>({
  async onConfirm() {
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) {
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const data = await formApi.getValues();
      data.menuIds = getTreeValuesWithAncestors(
        menuTree.value,
        data.menuIds ?? [],
        (menu) => menu.id,
      );
      await (formData.value?.id
        ? updateTenantPackage(data)
        : createTenantPackage(data));
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
      message.success($t('ui.actionMessage.operationSuccess'));
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      return;
    }
    const data = modalApi.getData();
    if (data?.id) {
      formData.value = { id: data.id };
    }
    // 加载菜单树
    await loadMenuTree();
    if (!data?.id) {
      return;
    }
    modalApi.lock();
    try {
      const detail = await getTenantPackage(data.id);
      formData.value = detail;
      await formApi.setValues({
        ...detail,
        menuIds: getTreeCheckedValues(
          menuTree.value,
          detail.menuIds ?? [],
          (menu) => menu.id,
        ),
      });
    } catch (error) {
      await modalApi.close();
      throw error;
    } finally {
      modalApi.unlock();
    }
  },
});

/** 加载菜单树 */
async function loadMenuTree() {
  menuLoading.value = true;
  try {
    const data = await getSimpleMenuList();
    menuTree.value = handleTree(data) as MenuSimpleRespVO[];
    isExpanded.value = false;
    await nextTick();
    menuTreeRef.value?.collapseAll();
  } finally {
    menuLoading.value = false;
  }
}

/** 全选/全不选 */
function handleSelectAll() {
  isAllSelected.value = !isAllSelected.value;
  if (isAllSelected.value) {
    const allIds = getAllNodeIds(menuTree.value);
    formApi.setFieldValue('menuIds', allIds);
  } else {
    formApi.setFieldValue('menuIds', []);
  }
}

/** 展开/折叠所有节点 */
function handleExpandAll() {
  isExpanded.value = !isExpanded.value;
  if (isExpanded.value) {
    menuTreeRef.value?.expandAll();
  } else {
    menuTreeRef.value?.collapseAll();
  }
}

/** 递归获取所有节点 ID */
function getAllNodeIds(nodes: any[], ids: number[] = []): number[] {
  nodes.forEach((node: any) => {
    ids.push(node.id);
    if (node.children && node.children.length > 0) {
      getAllNodeIds(node.children, ids);
    }
  });
  return ids;
}
</script>

<template>
  <Modal :title="title" class="w-2/5">
    <Form class="mx-6">
      <template #menuIds="slotProps">
        <Spin :spinning="menuLoading" wrapper-class-name="w-full">
          <Tree
            class="max-h-96 overflow-y-auto"
            :tree-data="menuTree"
            multiple
            bordered
            ref="menuTreeRef"
            v-bind="slotProps.componentProps"
            value-field="id"
            label-field="name"
          />
        </Spin>
      </template>
    </Form>
    <template #prepend-footer>
      <div class="flex flex-auto items-center">
        <Checkbox :checked="isAllSelected" @change="handleSelectAll">
          全选
        </Checkbox>
        <Checkbox :checked="isExpanded" @change="handleExpandAll">
          全部展开
        </Checkbox>
      </div>
    </template>
  </Modal>
</template>
