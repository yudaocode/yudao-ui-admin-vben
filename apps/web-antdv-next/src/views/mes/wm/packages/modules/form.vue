<!-- 装箱单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormType } from '../data';

import type {
  MesWmPackageRespVO,
  MesWmPackageSaveReqVO,
} from '#/api/mes/wm/packages';

import { computed, ref } from 'vue';

import { confirm, useVbenModal } from '@vben/common-ui';
import { MesWmPackageStatusEnum } from '@vben/constants';

import { Button, message, Tabs } from 'antdv-next';

import { useVbenForm } from '#/adapter/form';
import {
  createPackage,
  finishPackage,
  getPackage,
  updatePackage,
} from '#/api/mes/wm/packages';
import { $t } from '#/locales';

import { useFormSchema } from '../data';
import PackageLineList from './package-line-list.vue';
import SubPackageList from './sub-package-list.vue';

const emit = defineEmits<{ success: [] }>();
const formType = ref<FormType>('create');

const title = computed(() => {
  if (formType.value === 'detail') {
    return '查看装箱单';
  }
  return `${formType.value === 'update' ? '编辑' : '新增'}装箱单`;
});

const formData = ref<MesWmPackageRespVO>();
const subTabsName = ref('subPackage'); // 子表当前 tab
const packageTabItems = [
  { key: 'subPackage', label: '子箱' },
  { key: 'packageLine', label: '装箱清单' },
];
const originalSnapshot = ref(''); // 表单原始数据快照，用于 finish 时跳过未变更的保存请求

const isEditable = computed(() =>
  ['create', 'update'].includes(formType.value),
);
const canFinish = computed(
  () =>
    formType.value === 'update' &&
    formData.value?.status === MesWmPackageStatusEnum.PREPARE,
);

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-1',
    labelWidth: 110,
  },
  layout: 'horizontal',
  schema: [],
  showDefaultActions: false,
  wrapperClass: 'grid-cols-3',
});

/** 提交表单（create/update），新增成功后切换为编辑态以继续维护子表 */
async function handleSubmit(): Promise<boolean> {
  const { valid } = await formApi.validate();
  if (!valid) {
    return false;
  }
  const data = (await formApi.getValues()) as MesWmPackageSaveReqVO;
  if (formData.value?.id) {
    await updatePackage({ ...data, id: formData.value.id });
    formData.value = { ...formData.value, ...data };
  } else {
    const id = await createPackage(data);
    formData.value = {
      ...data,
      id,
      status: MesWmPackageStatusEnum.PREPARE,
    } as MesWmPackageRespVO;
    await formApi.setFieldValue('id', id);
    await formApi.setFieldValue('status', MesWmPackageStatusEnum.PREPARE);
    formType.value = 'update';
  }
  // 刷新快照，下次 finish 用于判断是否需要再保存
  originalSnapshot.value = JSON.stringify(await formApi.getValues());
  return true;
}

/** 完成装箱单：编辑态有修改时先保存，再调用完成接口 */
async function handleFinish() {
  const id = formData.value?.id;
  if (!id) {
    return;
  }
  try {
    await confirm('确认完成该装箱单？完成后将不可编辑。');
  } catch {
    return;
  }
  const { valid } = await formApi.validate();
  if (!valid) {
    return;
  }
  modalApi.lock();
  try {
    const current = JSON.stringify(await formApi.getValues());
    if (current !== originalSnapshot.value) {
      const data = (await formApi.getValues()) as MesWmPackageSaveReqVO;
      await updatePackage({ ...data, id });
      originalSnapshot.value = current;
    }
    await finishPackage(id);
    message.success('完成成功');
    await modalApi.close();
    emit('success');
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    if (formType.value === 'detail') {
      await modalApi.close();
      return;
    }
    modalApi.lock();
    try {
      // 提交请求
      const ok = await handleSubmit();
      if (!ok) {
        return;
      }
      message.success($t('ui.actionMessage.operationSuccess'));
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      formData.value = undefined;
      originalSnapshot.value = '';
      return;
    }
    subTabsName.value = 'subPackage';
    const data = modalApi.getData() as { formType: FormType; id?: number };
    formType.value = data.formType;
    formApi.setState({ schema: useFormSchema(formType.value, formApi) });
    formApi.setDisabled(formType.value === 'detail');
    modalApi.setState({ showConfirmButton: formType.value !== 'detail' });
    if (data?.id) {
      modalApi.lock();
      try {
        const detail = await getPackage(data.id);
        if (!detail) {
          message.warning('记录不存在或已删除');
          await modalApi.close();
          return;
        }
        formData.value = detail;
        await formApi.setValues(formData.value);
      } catch (error) {
        await modalApi.close();
        throw error;
      } finally {
        modalApi.unlock();
      }
    }
    // 记录初始快照，后续 finish 用于判断是否需要再保存
    originalSnapshot.value = JSON.stringify(await formApi.getValues());
  },
});
</script>

<template>
  <Modal :title="title" class="w-4/5">
    <Form class="mx-4" />
    <Tabs
      v-if="formData?.id"
      v-model:active-key="subTabsName"
      :items="packageTabItems"
      class="mx-4 mt-4"
    >
      <template #contentRender="{ item }">
        <SubPackageList
          v-if="item.key === 'subPackage'"
          :editable="isEditable"
          :package-id="formData.id"
        />
        <PackageLineList
          v-else-if="item.key === 'packageLine'"
          :editable="isEditable"
          :package-id="formData.id"
        />
      </template>
    </Tabs>
    <template #prepend-footer>
      <div class="flex flex-auto items-center gap-2">
        <Button v-if="canFinish" type="primary" @click="handleFinish">
          完成
        </Button>
      </div>
    </template>
  </Modal>
</template>
