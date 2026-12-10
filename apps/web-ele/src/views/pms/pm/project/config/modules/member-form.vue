<!-- 项目成员新增和编辑表单 -->
<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '#/api/pms/pm/project/member';

import { computed, ref } from 'vue';

import { useVbenModal } from '@vben/common-ui';

import { ElAvatar, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { updateProjectMemberList } from '#/api/pms/pm/project/member';
import { PmsProjectMemberLevel } from '#/views/pms/pm/utils/constants';

import { useProjectMemberFormSchema } from '../data';

defineOptions({ name: 'PmsProjectMemberForm' });

const emit = defineEmits<{ success: [] }>();

const title = computed(
  () =>
    `${projectName.value} - ${formType.value === 'create' ? '新增成员' : '修改成员'}`,
);
const formType = ref<'create' | 'update'>('create');
const projectId = ref<number>();
const projectName = ref('');
const currentMember = ref<PmsProjectMemberRespVO>(); // 当前编辑成员
const existingUserIds = ref<number[]>([]); // 已加入项目的用户编号

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 88,
  },
  layout: 'horizontal',
  schema: useProjectMemberFormSchema(() => existingUserIds.value),
  showDefaultActions: false,
});

/** 重置表单 */
function resetForm() {
  projectId.value = undefined;
  currentMember.value = undefined;
  existingUserIds.value = [];
}

const [Modal, modalApi] = useVbenModal<{
  formType: 'create' | 'update';
  member?: PmsProjectMemberRespVO;
  memberList: PmsProjectMemberRespVO[];
  projectId: number;
  projectName: string;
}>({
  class: 'w-[560px]',
  async onConfirm() {
    if (!projectId.value) return;
    // 校验表单
    const { valid } = await formApi.validate();
    if (!valid) return;
    modalApi.lock();
    try {
      // 提交请求
      const values = (await formApi.getValues()) as {
        level: number;
        userIds: number[];
      };
      await updateProjectMemberList(
        projectId.value,
        values.userIds.map((userId) => ({ userId, level: values.level })),
      );
      ElMessage.success(
        formType.value === 'create' ? '成员添加成功' : '成员修改成功',
      );
      await modalApi.close();
      // 发送操作成功的事件
      emit('success');
    } finally {
      modalApi.unlock();
    }
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) return;
    const data = modalApi.getData()!;
    resetForm();
    formType.value = data.formType;
    projectId.value = data.projectId;
    projectName.value = data.projectName;
    currentMember.value = data.member;
    existingUserIds.value = data.memberList.map((item) => item.userId);
    await formApi.setValues({
      memberId: data.member?.userId,
      userIds: data.member ? [data.member.userId] : [],
      level: data.member?.level || PmsProjectMemberLevel.WRITE,
    });
  },
});
</script>

<template>
  <Modal :title="title">
    <Form class="mx-4">
      <!-- 修改成员时，只读展示当前成员 -->
      <template #member>
        <div class="flex items-center gap-2">
          <ElAvatar :size="30" :src="currentMember?.avatar">
            {{ currentMember?.nickname?.slice(0, 1) }}
          </ElAvatar>
          <span>{{
            currentMember?.nickname || `用户 #${currentMember?.userId}`
          }}</span>
        </div>
      </template>
    </Form>
  </Modal>
</template>
