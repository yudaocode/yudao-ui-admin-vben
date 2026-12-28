<!-- 个人中心页 -->
<script setup lang="ts">
import type { UserProfileRespVO } from '#/api/system/user/profile';

import { onMounted, ref } from 'vue';

import { Page } from '@vben/common-ui';
import { useUserStore } from '@vben/stores';

import { Card, TabPane, Tabs } from 'antdv-next';

import { getAuthPermissionInfo } from '#/api';
import { getUserProfile } from '#/api/system/user/profile';

import BaseInfo from './modules/base-info.vue';
import ProfileUser from './modules/profile-user.vue';
import ResetPwd from './modules/reset-pwd.vue';
import UserSocial from './modules/user-social.vue';

const userStore = useUserStore();
const activeName = ref('basicInfo');

const profile = ref<UserProfileRespVO>();
/** 加载个人信息 */
async function loadProfile() {
  profile.value = await getUserProfile();
}

/** 刷新个人信息 */
async function refreshProfile() {
  // 加载个人信息
  await loadProfile();

  // 更新 store
  const authPermissionInfo = await getAuthPermissionInfo();
  if (!authPermissionInfo) {
    return;
  }
  const { user } = authPermissionInfo;
  userStore.setUserInfo({ ...user, userId: String(user.id) });
}

/** 初始化 */
onMounted(loadProfile);
</script>

<template>
  <Page auto-content-height>
    <div class="flex">
      <!-- 左侧 个人信息 -->
      <Card class="w-2/5" title="个人信息">
        <ProfileUser :profile="profile" @success="refreshProfile" />
      </Card>

      <!-- 右侧 标签页 -->
      <Card class="ml-3 w-3/5">
        <Tabs v-model:active-key="activeName" class="-mt-4">
          <TabPane key="basicInfo" tab="基本设置">
            <BaseInfo :profile="profile" @success="refreshProfile" />
          </TabPane>
          <TabPane key="resetPwd" tab="密码设置">
            <ResetPwd />
          </TabPane>
          <!-- antdv-next 的 TabPane 未声明 props，需要使用 camelCase 的 forceRender，才能预挂载以处理社交绑定回调 -->
          <TabPane
            key="userSocial"
            tab="社交绑定"
            v-bind="{ forceRender: true }"
          >
            <UserSocial v-model:active-name="activeName" />
          </TabPane>
          <!-- TODO @芋艿：在线设备 -->
        </Tabs>
      </Card>
    </div>
  </Page>
</template>
