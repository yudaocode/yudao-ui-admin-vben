<!-- 报表分享访问页 -->
<script lang="ts" setup>
import type { Component } from 'vue';

import { computed, defineAsyncComponent } from 'vue';
import { useRoute } from 'vue-router';

import { AJ_REPORT_TYPE, useAjShareSession } from '@vben/plugins/ajreport';

import {
  ElAlert,
  ElButton,
  ElCard,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElResult,
} from 'element-plus';

import { shareAccessApi } from '#/api/report/ajreport/share/access';

/**
 * 报表匿名分享页：凭分享自身的访问令牌打开，与后台登录无关（路由守卫对它直接放行，不加载后台用户信息和菜单）。
 * 按报表类型渲染大屏、Word、PDF、打印模板或 Excel 查看器；各查看器体积大，只在通过校验后按类型加载
 */
defineOptions({ name: 'ReportAjShareLink' });

/**
 * 已迁移的查看器：按报表类型异步加载。未迁移的类型不渲染占位查看器，如实提示
 */
const viewers: Record<string, Component> = {
  [AJ_REPORT_TYPE.DASHBOARD]: defineAsyncComponent(
    () => import('../../dashboard/viewer/index.vue'),
  ),
  [AJ_REPORT_TYPE.EXCEL]: defineAsyncComponent(
    () => import('../../document/excel/viewer/index.vue'),
  ),
  [AJ_REPORT_TYPE.WORD]: defineAsyncComponent(
    () => import('../../document/word/viewer/index.vue'),
  ),
  [AJ_REPORT_TYPE.PDF]: defineAsyncComponent(
    () => import('../../document/pdf/viewer/index.vue'),
  ),
  [AJ_REPORT_TYPE.PRINT]: defineAsyncComponent(
    () => import('../../print/viewer/index.vue'),
  ),
};

const route = useRoute();

const {
  accessToken,
  errorMessage,
  handleVerify,
  info,
  init,
  password,
  passwordNotice,
  refreshAccessToken,
  state,
  verifying,
  viewerKey,
} = useAjShareSession({
  api: shareAccessApi,
  shareCode: () => String(route.params.shareCode || ''),
  notifyError: (msg) => ElMessage.error(msg),
  notifyWarning: (msg) => ElMessage.warning(msg),
});

const viewerComponent = computed(() =>
  info.value ? viewers[info.value.reportType] : undefined,
);
</script>

<template>
  <div class="bg-background-deep h-screen w-screen overflow-hidden">
    <!-- 加载中 -->
    <div
      v-if="state === 'loading'"
      v-loading="true"
      class="flex size-full items-center justify-center"
    ></div>

    <!-- 链接失效或出错 -->
    <div
      v-else-if="state === 'invalid'"
      class="flex size-full items-center justify-center"
    >
      <ElResult icon="warning" title="链接无法访问" :sub-title="errorMessage">
        <template #extra>
          <ElButton type="primary" @click="init">重新访问</ElButton>
        </template>
      </ElResult>
    </div>

    <!-- 输入分享码 -->
    <div
      v-else-if="state === 'password'"
      class="flex size-full items-center justify-center"
    >
      <ElCard class="w-[360px]" shadow="never">
        <div class="text-foreground mb-5 text-center text-lg font-semibold">
          {{ info?.reportName || '报表分享' }}
        </div>
        <ElAlert
          v-if="passwordNotice"
          class="mb-3"
          type="warning"
          :closable="false"
          show-icon
          :title="passwordNotice"
        />
        <ElForm @submit.prevent="handleVerify">
          <ElFormItem label="分享码">
            <ElInput
              v-model="password"
              maxlength="10"
              placeholder="请输入分享码"
              clearable
              @keyup.enter="handleVerify"
            />
          </ElFormItem>
          <ElButton
            type="primary"
            class="w-full"
            :loading="verifying"
            @click="handleVerify"
          >
            查看报表
          </ElButton>
        </ElForm>
      </ElCard>
    </div>

    <!-- 报表内容：按报表类型渲染对应的查看器 -->
    <template v-else-if="state === 'ready'">
      <component
        :is="viewerComponent"
        v-if="viewerComponent"
        :key="viewerKey"
        :share-token="accessToken"
        :file-name="info?.reportName"
        :refresh-token="refreshAccessToken"
      />
      <div v-else class="flex size-full items-center justify-center">
        <ElResult
          icon="info"
          :title="info?.reportName || '报表分享'"
          sub-title="分享链接有效，但当前前端尚未提供该类型报表的查看器"
        />
      </div>
    </template>
  </div>
</template>
