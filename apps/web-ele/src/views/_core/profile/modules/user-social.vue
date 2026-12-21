<script setup lang="tsx">
import type { VxeTableGridOptions } from '#/adapter/vxe-table';

import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import { confirm } from '@vben/common-ui';
import { DICT_TYPE, SystemUserSocialTypeEnum } from '@vben/constants';
import { getDictLabel } from '@vben/hooks';
import {
  buildSocialRedirectUri,
  clearSocialCallback,
  getQueryParam,
  getSocialCallback,
} from '@vben/utils';

import { ElButton, ElCard, ElImage, ElMessage } from 'element-plus';

import { useVbenVxeGrid } from '#/adapter/vxe-table';
import { socialAuthRedirect } from '#/api/core/auth';
import {
  bindSocialUser,
  getBindSocialUserList,
  unbindSocialUser,
} from '#/api/system/social/user';
import { $t } from '#/locales';

/** 已绑定的社交用户，接口只返回精简字段 */
type BindSocialUser = Awaited<ReturnType<typeof getBindSocialUserList>>[number];

defineProps<{
  activeName: string; // 当前标签页，绑定成功后切到社交绑定页
}>();

const emit = defineEmits<{
  (e: 'update:activeName', v: string): void;
}>();

const router = useRouter();
const bindList = ref<BindSocialUser[]>([]); // 已经绑定的平台
const allBindList = computed<any[]>(() => {
  return Object.values(SystemUserSocialTypeEnum).map((social) => {
    const socialUser = bindList.value.find((item) => item.type === social.type);
    return {
      ...social,
      socialUser,
    };
  });
});

/** 社交平台绑定列表的字段 */
function useGridColumns(): VxeTableGridOptions['columns'] {
  return [
    {
      field: 'type',
      title: '绑定平台',
      minWidth: 100,
      cellRender: {
        name: 'CellDict',
        props: { type: DICT_TYPE.SYSTEM_SOCIAL_TYPE },
      },
    },
    {
      field: 'openid',
      title: '标识',
      minWidth: 180,
    },
    {
      field: 'nickname',
      title: '昵称',
      minWidth: 180,
    },
    {
      field: 'operation',
      title: '操作',
      minWidth: 80,
      align: 'center',
      fixed: 'right',
      slots: {
        default: ({ row }: { row: BindSocialUser }) => {
          return (
            <ElButton onClick={() => onUnbind(row)} type="text">
              解绑
            </ElButton>
          );
        },
      },
    },
  ];
}

const [Grid, gridApi] = useVbenVxeGrid({
  gridOptions: {
    columns: useGridColumns(),
    minHeight: 0,
    keepSource: true,
    proxyConfig: {
      ajax: {
        query: async () => {
          bindList.value = await getBindSocialUserList();
          return bindList.value;
        },
      },
    },
    rowConfig: {
      keyField: 'id',
    },
    pagerConfig: {
      enabled: false,
    },
    toolbarConfig: {
      enabled: false,
    },
  },
});

/** 解绑账号 */
async function onUnbind(row: BindSocialUser) {
  try {
    await confirm(
      `确定解绑[${getDictLabel(DICT_TYPE.SYSTEM_SOCIAL_TYPE, row.type)}]平台的[${row.openid}]账号吗？`,
    );
  } catch {
    return;
  }
  await unbindSocialUser({ type: row.type, openid: row.openid });
  // 提示成功
  ElMessage.success($t('ui.actionMessage.operationSuccess'));
  await gridApi.reload();
}

/** 绑定账号（跳转授权页面） */
async function onBind(bind: any) {
  const type = bind.type;
  if (type <= 0) {
    return;
  }
  try {
    // 计算 redirectUri
    // tricky: type 需要先 encode 一次，否则钉钉回调会丢失。配合 getQueryParam() 使用
    const href = router.resolve('/profile').href;
    const redirectUri = buildSocialRedirectUri(href, { type });

    // 进行跳转
    window.location.href = await socialAuthRedirect(type, redirectUri);
  } catch (error) {
    console.error('社交绑定处理失败:', error);
  }
}

/** 监听路由变化，处理社交绑定回调 */
async function bindSocial() {
  // 社交绑定
  const type = Number(getQueryParam('type'));
  const { code, state } = getSocialCallback();
  if (!code) {
    return;
  }
  // 清理 URL 参数，避免刷新重复触发
  clearSocialCallback(router.options.history);
  // 同步当前路由、标签页：history 路由时，它们仍带有 code 等参数，重新打开标签页会带回 code
  // 注意：Profile 路由的 fullPathKey 为 false，替换后更新原标签页，不会重建页面
  await router.replace(router.options.history.location);
  await bindSocialUser({ type, code, state });
  // 提示成功
  ElMessage.success('绑定成功');
  emit('update:activeName', 'userSocial');
  await gridApi.reload();
}

/** 初始化 */
onMounted(bindSocial);
</script>

<template>
  <div class="flex flex-col">
    <Grid />

    <div class="pb-3">
      <div
        class="grid grid-cols-1 gap-2 px-2 sm:grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-3"
      >
        <ElCard v-for="item in allBindList" :key="item.type" class="!mb-2">
          <div class="flex w-full items-center gap-4">
            <ElImage
              :src="item.img"
              style="width: 40px; height: 40px"
              :alt="item.title"
              :preview-disabled="true"
              fit="contain"
            />
            <div class="flex flex-1 items-center justify-between">
              <div class="flex flex-col">
                <h4 class="mb-1 text-sm text-black/85 dark:text-white/85">
                  {{ getDictLabel(DICT_TYPE.SYSTEM_SOCIAL_TYPE, item.type) }}
                </h4>
                <span class="text-black/45 dark:text-white/45">
                  <template v-if="item.socialUser">
                    {{ item.socialUser?.nickname || item.socialUser?.openid }}
                  </template>
                  <template v-else>
                    绑定
                    {{ getDictLabel(DICT_TYPE.SYSTEM_SOCIAL_TYPE, item.type) }}
                    账号
                  </template>
                </span>
              </div>
              <ElButton
                :disabled="!!item.socialUser"
                size="small"
                type="text"
                @click="onBind(item)"
              >
                {{ item.socialUser ? '已绑定' : '绑定' }}
              </ElButton>
            </div>
          </div>
        </ElCard>
      </div>
    </div>
  </div>
</template>
