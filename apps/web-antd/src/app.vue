<script lang="ts" setup>
import { computed } from 'vue';

import { useAntdDesignTokens } from '@vben/hooks';
import { i18n, localeDirection } from '@vben/locales';
import { preferences, usePreferences } from '@vben/preferences';

import { App, ConfigProvider, theme } from 'ant-design-vue';

import { antdLocale } from '#/locales';

defineOptions({ name: 'App' });

const { isDark } = usePreferences();
const { tokens } = useAntdDesignTokens();
const direction = computed(() => localeDirection(i18n.global.locale.value));

/** 获取暗色下的链接 token */
function getDarkLinkTokens() {
  const rootStyles = getComputedStyle(document.documentElement);
  const getColor = (variable: string) =>
    `hsl(${rootStyles.getPropertyValue(variable)})`;
  const colorLink = getColor('--primary-300');
  return {
    colorLink,
    colorLinkActive: colorLink,
    colorLinkHover: getColor('--primary-200'),
  };
}

const tokenTheme = computed(() => {
  const algorithm = isDark.value
    ? [theme.darkAlgorithm]
    : [theme.defaultAlgorithm];

  // antd 紧凑模式算法
  if (preferences.app.compact) {
    algorithm.push(theme.compactAlgorithm);
  }

  return {
    algorithm,
    token: isDark.value ? { ...tokens, ...getDarkLinkTokens() } : tokens,
  };
});
</script>

<template>
  <ConfigProvider
    :direction="direction"
    :locale="antdLocale"
    :theme="tokenTheme"
  >
    <App>
      <RouterView />
    </App>
  </ConfigProvider>
</template>
