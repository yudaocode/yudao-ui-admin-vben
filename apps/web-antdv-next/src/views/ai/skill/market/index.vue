<!-- 技能市场页 -->
<script lang="ts" setup>
import type { AiSkillRespVO } from '#/api/ai/skill';

import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';

import { DocAlert, Page } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';

import {
  Button,
  Card,
  Col,
  Empty,
  Input,
  Pagination,
  Row,
  Tag,
} from 'antdv-next';

import { getSkillMarketPage } from '#/api/ai/skill';
import { MarketCard } from '#/views/ai/components';

defineOptions({ name: 'AiSkillMarket' });

const router = useRouter();

const loading = ref(true);
const list = ref<AiSkillRespVO[]>([]);
const total = ref(0);
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined as string | undefined,
});

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true;
  try {
    const data = await getSkillMarketPage(queryParams);
    list.value = data.list;
    total.value = data.total;
  } finally {
    loading.value = false;
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1;
  handleRefresh();
}

/** 重置搜索条件 */
function handleReset() {
  queryParams.name = undefined;
  handleQuery();
}

/** 只读查看技能文件 */
function handleView(item: AiSkillRespVO) {
  router.push({
    name: 'AiSkillFile',
    params: { skillId: item.id },
    query: { from: 'market', readonly: 'true' },
  });
}

/** 初始化 */
onMounted(handleRefresh);
</script>

<template>
  <Page auto-content-height>
    <template #doc>
      <DocAlert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
    </template>
    <div class="flex h-full flex-col gap-2">
      <!-- 搜索 -->
      <Card :styles="{ body: { padding: '16px' } }">
        <div class="flex flex-wrap items-center gap-3">
          <Input
            v-model:value="queryParams.name"
            allow-clear
            class="!w-[240px]"
            placeholder="请输入技能名称"
            @press-enter="handleQuery"
          >
            <template #prefix>
              <span class="text-muted-foreground">技能名称</span>
            </template>
          </Input>
          <Button type="primary" @click="handleQuery">
            <IconifyIcon icon="lucide:search" class="mr-1" /> 搜索
          </Button>
          <Button @click="handleReset">
            <IconifyIcon icon="lucide:rotate-ccw" class="mr-1" /> 重置
          </Button>
        </div>
      </Card>

      <!-- 卡片列表 -->
      <Card
        class="min-h-0 flex-1"
        :styles="{
          body: {
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            padding: '16px',
          },
        }"
      >
        <div
          v-loading="loading"
          class="relative min-h-[200px] flex-1 overflow-y-auto overflow-x-hidden"
        >
          <Row v-if="list.length > 0" :gutter="[16, 16]">
            <Col
              v-for="item in list"
              :key="item.id"
              :xs="24"
              :sm="12"
              :lg="8"
              :xl="6"
            >
              <MarketCard
                :title="item.name"
                :description="item.description"
                icon="lucide:wand-sparkles"
              >
                <template #meta>
                  <Tag class="!mr-0">v{{ item.version }}</Tag>
                  <span class="flex items-center gap-0.5">
                    <IconifyIcon icon="lucide:file-text" class="size-3" />
                    {{ item.fileCount ?? 0 }} 个文件
                  </span>
                </template>
                <template #actions>
                  <Button type="link" size="small" @click="handleView(item)">
                    <IconifyIcon icon="lucide:eye" class="mr-1" /> 查看
                  </Button>
                </template>
              </MarketCard>
            </Col>
          </Row>
          <Empty v-else-if="!loading" class="mt-10" />
        </div>
        <div class="flex justify-end pt-3">
          <Pagination
            v-model:current="queryParams.pageNo"
            v-model:page-size="queryParams.pageSize"
            :total="total"
            :page-size-options="['12', '24', '48']"
            :show-total="(value: number) => `共 ${value} 条`"
            show-size-changer
            @change="() => handleRefresh()"
          />
        </div>
      </Card>
    </div>
  </Page>
</template>
