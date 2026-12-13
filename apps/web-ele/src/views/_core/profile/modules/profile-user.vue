<script setup lang="ts">
import type { SystemUserProfileApi } from '#/api/system/user/profile';
import type { CropperUploadParams } from '#/components/cropper';

import { IconifyIcon } from '@vben/icons';
import { buildUUID, formatDateTime } from '@vben/utils';

import { ElDescriptions, ElDescriptionsItem, ElTooltip } from 'element-plus';

import { updateUserProfile } from '#/api/system/user/profile';
import { CropperAvatar } from '#/components/cropper';
import { useUpload } from '#/components/upload/use-upload';

defineProps<{
  profile?: SystemUserProfileApi.UserProfileRespVO;
}>();

const emit = defineEmits<{ success: [] }>();

/** 上传头像并保存到个人资料，返回头像 URL */
async function uploadAvatar({ file }: CropperUploadParams) {
  const { httpRequest } = useUpload();
  // 1. 裁剪结果为 PNG，换成唯一文件名，避免同日同名的头像相互覆盖
  const avatarFile = new File([file], `avatar_${buildUUID()}.png`, {
    type: file.type,
  });
  // 2. 上传文件，得到头像 URL
  const avatar = await httpRequest(avatarFile);
  // 3. 保存到个人资料
  await updateUserProfile({ avatar });
  return avatar;
}
</script>

<template>
  <div v-if="profile">
    <div class="flex flex-col items-center">
      <ElTooltip content="点击上传头像">
        <CropperAvatar
          :show-btn="false"
          :upload-api="uploadAvatar"
          :value="profile.avatar"
          :width="120"
          @change="emit('success')"
        />
      </ElTooltip>
    </div>
    <div class="mt-8">
      <ElDescriptions :column="2" border>
        <ElDescriptionsItem label="用户账号">
          <template #label>
            <div class="flex items-center">
              <IconifyIcon icon="ant-design:user-outlined" class="mr-1" />
              用户账号
            </div>
          </template>
          {{ profile.username }}
        </ElDescriptionsItem>
        <ElDescriptionsItem>
          <template #label>
            <div class="flex items-center">
              <IconifyIcon
                icon="ant-design:user-switch-outlined"
                class="mr-1"
              />
              所属角色
            </div>
          </template>
          {{ profile.roles.map((role) => role.name).join(',') }}
        </ElDescriptionsItem>
        <ElDescriptionsItem>
          <template #label>
            <div class="flex items-center">
              <IconifyIcon icon="ant-design:phone-outlined" class="mr-1" />
              手机号码
            </div>
          </template>
          {{ profile.mobile }}
        </ElDescriptionsItem>
        <ElDescriptionsItem>
          <template #label>
            <div class="flex items-center">
              <IconifyIcon icon="ant-design:mail-outlined" class="mr-1" />
              用户邮箱
            </div>
          </template>
          {{ profile.email }}
        </ElDescriptionsItem>
        <ElDescriptionsItem>
          <template #label>
            <div class="flex items-center">
              <IconifyIcon icon="ant-design:team-outlined" class="mr-1" />
              所属部门
            </div>
          </template>
          {{ profile.dept?.name }}
        </ElDescriptionsItem>
        <ElDescriptionsItem>
          <template #label>
            <div class="flex items-center">
              <IconifyIcon
                icon="ant-design:usergroup-add-outlined"
                class="mr-1"
              />
              所属岗位
            </div>
          </template>
          {{
            profile.posts && profile.posts.length > 0
              ? profile.posts.map((post) => post.name).join(',')
              : '-'
          }}
        </ElDescriptionsItem>
        <ElDescriptionsItem>
          <template #label>
            <div class="flex items-center">
              <IconifyIcon
                icon="ant-design:clock-circle-outlined"
                class="mr-1"
              />
              创建时间
            </div>
          </template>
          {{ formatDateTime(profile.createTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem>
          <template #label>
            <div class="flex items-center">
              <IconifyIcon icon="ant-design:login-outlined" class="mr-1" />
              登录时间
            </div>
          </template>
          {{ formatDateTime(profile.loginDate) }}
        </ElDescriptionsItem>
      </ElDescriptions>
    </div>
  </div>
</template>
