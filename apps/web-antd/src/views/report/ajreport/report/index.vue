<!-- 报表查看页 -->
<script lang="ts" setup>
import type { Component } from 'vue';

import type { AjReportRespVO } from '#/api/report/ajreport/report';

import { computed, defineAsyncComponent, ref, watch } from 'vue';
import { useRoute } from 'vue-router';

import { Page } from '@vben/common-ui';
import { AJ_REPORT_TYPE } from '@vben/plugins/ajreport';

import { Empty, Spin } from 'ant-design-vue';

import { getReportByCode } from '#/api/report/ajreport/report';

/**
 * 看表宿主页：业务菜单挂载的看表页（菜单组件 report/ajreport/report/index，路由查询参数 reportCode）。
 * 先用 getReportByCode 取报表类型（打印模板的编码按不存在处理），再用对应类型的查看器内嵌渲染；
 * 查看器加 key（类型 + 编码），编码变化时重建，晚到的旧请求结果丢弃。
 * 只登记已迁移的查看器，其余类型如实提示暂不支持。
 */
defineOptions({ name: 'ReportAjReport' });

const viewers: Record<string, Component> = {
  [AJ_REPORT_TYPE.EXCEL]: defineAsyncComponent(
    () => import('../document/excel/viewer/index.vue'),
  ),
  [AJ_REPORT_TYPE.WORD]: defineAsyncComponent(
    () => import('../document/word/viewer/index.vue'),
  ),
  [AJ_REPORT_TYPE.PDF]: defineAsyncComponent(
    () => import('../document/pdf/viewer/index.vue'),
  ),
}; // 各查看器体积大，按类型异步加载

const route = useRoute();

const loading = ref(false);
const errorMessage = ref('');
const report = ref<AjReportRespVO>();

const reportCode = computed(() => {
  const code = route.query.reportCode;
  return String(Array.isArray(code) ? code[0] || '' : code || '').trim();
});
const viewerComponent = computed(() =>
  report.value ? viewers[report.value.type] : undefined,
);
const viewerKey = computed(() => `${report.value?.type}:${report.value?.code}`);

/** 接口错误的说明：管理端业务错误是带 response 的对象，网络错误是 Error */
function errorText(error: any) {
  return (
    error?.response?.data?.msg ||
    error?.data?.msg ||
    (error instanceof Error ? error.message : '') ||
    '报表不存在或没有查看权限'
  );
}

/**
 * 按编码取报表类型
 *
 * @param isStale 编码已经变了、或页面已离开时返回 true：晚到的结果丢弃，不盖掉新编码的内容
 */
async function load(code: string, isStale: () => boolean) {
  report.value = undefined;
  errorMessage.value = '';
  if (!code) {
    loading.value = false;
    errorMessage.value = '缺少报表编码（reportCode）';
    return;
  }
  loading.value = true;
  try {
    const result = await getReportByCode(code);
    if (isStale()) {
      return;
    }
    if (!result) {
      errorMessage.value = '报表不存在或没有查看权限';
    } else if (viewers[result.type]) {
      report.value = result;
    } else {
      errorMessage.value = `暂不支持查看该类型的报表（${result.type}）`;
    }
  } catch (error) {
    if (isStale()) {
      return;
    }
    errorMessage.value = errorText(error);
  } finally {
    if (!isStale()) {
      loading.value = false;
    }
  }
}

watch(
  reportCode,
  (code, _oldCode, onCleanup) => {
    let stale = false;
    onCleanup(() => {
      stale = true;
    });
    void load(code, () => stale);
  },
  { immediate: true },
);
</script>

<template>
  <Page auto-content-height>
    <Spin
      :spinning="loading"
      wrapper-class-name="h-full [&>.ant-spin-container]:h-full"
    >
      <div class="bg-card size-full overflow-hidden">
        <div
          v-if="!loading && errorMessage"
          class="flex size-full items-center justify-center"
        >
          <Empty :description="errorMessage" />
        </div>
        <component
          :is="viewerComponent"
          v-else-if="viewerComponent && report"
          :key="viewerKey"
          :report-code="report.code"
          embedded
        />
      </div>
    </Spin>
  </Page>
</template>
