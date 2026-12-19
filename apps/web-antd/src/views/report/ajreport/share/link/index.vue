<!-- 报表分享访问页 -->
<script lang="ts" setup>
import type { Component } from 'vue';

import { computed, defineAsyncComponent } from 'vue';
import { useRoute } from 'vue-router';

import { AJ_REPORT_TYPE, useAjShareSession } from '@vben/plugins/ajreport';

import {
  Alert,
  Button,
  Card,
  Form,
  FormItem,
  Input,
  message,
  Result,
  Spin,
} from 'ant-design-vue';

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
  notifyError: (msg) => message.error(msg),
  notifyWarning: (msg) => message.warning(msg),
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
      class="flex size-full items-center justify-center"
    >
      <Spin size="large" />
    </div>

    <!-- 链接失效或出错 -->
    <div
      v-else-if="state === 'invalid'"
      class="flex size-full items-center justify-center"
    >
      <Result status="warning" title="链接无法访问" :sub-title="errorMessage">
        <template #extra>
          <Button type="primary" @click="init">重新访问</Button>
        </template>
      </Result>
    </div>

    <!-- 输入分享码 -->
    <div
      v-else-if="state === 'password'"
      class="flex size-full items-center justify-center"
    >
      <Card class="w-[360px]" :bordered="false">
        <div class="text-foreground mb-5 text-center text-lg font-semibold">
          {{ info?.reportName || '报表分享' }}
        </div>
        <Alert
          v-if="passwordNotice"
          class="mb-3"
          type="warning"
          show-icon
          :message="passwordNotice"
        />
        <Form @submit.prevent="handleVerify">
          <FormItem label="分享码">
            <Input
              v-model:value="password"
              :maxlength="10"
              placeholder="请输入分享码"
              allow-clear
              @press-enter="handleVerify"
            />
          </FormItem>
          <Button
            type="primary"
            block
            :loading="verifying"
            @click="handleVerify"
          >
            查看报表
          </Button>
        </Form>
      </Card>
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
        <Result
          status="info"
          :title="info?.reportName || '报表分享'"
          sub-title="分享链接有效，但当前前端尚未提供该类型报表的查看器"
        />
      </div>
    </template>
  </div>
</template>
