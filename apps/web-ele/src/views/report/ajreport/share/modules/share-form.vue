<script lang="ts" setup>
import type { ReportAjShareApi } from '#/api/report/ajreport/share';

import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';

import { useVbenModal } from '@vben/common-ui';
import { AJ_REPORT_TYPE, resolveShareUrl } from '@vben/plugins/ajreport';

import { useClipboard } from '@vueuse/core';
import { ElButton, ElInput, ElMessage } from 'element-plus';

import { useVbenForm } from '#/adapter/form';
import { createShare } from '#/api/report/ajreport/share';
import { Qrcode } from '#/components/qrcode';

import { useShareFormSchema } from '../data';

/** 创建分享弹窗：供数据报表、大屏、打印模板三个列表共用 */
defineOptions({ name: 'ReportAjShareForm' });

/** 打开时传入的报表 */
interface ShareTarget {
  reportCode: string;
  reportName: string;
  reportType: string;
}

const router = useRouter();
const { copy: copyText } = useClipboard({ legacy: true });

const target = ref<ShareTarget>();
const created = ref(false); // 是否已创建：创建后展示链接和分享码
const result = ref({ url: '', password: '' }); // 创建结果；分享码只在这里出现一次

const title = computed(() => {
  if (!target.value) {
    return '分享';
  }
  // 打印模板显示为「打印模板」，其余类型沿用「报表」
  const typeName =
    target.value.reportType === AJ_REPORT_TYPE.PRINT ? '打印模板' : '报表';
  return `【${target.value.reportName}】${typeName}分享`;
});
const shareText = computed(() =>
  result.value.password
    ? `AJ-Report分享链接：${result.value.url}  分享码：${result.value.password}`
    : `AJ-Report分享链接：${result.value.url}`,
); // 「复制链接和分享码」的内容

const [Form, formApi] = useVbenForm({
  commonConfig: {
    componentProps: {
      class: 'w-full',
    },
    formItemClass: 'col-span-2',
    labelWidth: 80,
  },
  layout: 'horizontal',
  schema: useShareFormSchema(),
  showDefaultActions: false,
});

/** 复制到剪贴板 */
async function copy(text: string) {
  try {
    await copyText(text);
    ElMessage.success('复制成功');
  } catch {
    ElMessage.error('复制失败，请手动复制');
  }
}

/** 创建分享链接 */
async function submitForm() {
  const { valid } = await formApi.validate();
  if (!valid || !target.value) {
    return;
  }
  modalApi.lock();
  try {
    const values = await formApi.getValues();
    // 没开启分享码时不提交自定义分享码
    const data: ReportAjShareApi.ShareCreateReq = {
      reportCode: target.value.reportCode,
      validDays: values.validDays,
      passwordEnabled: !!values.passwordEnabled,
      password:
        values.passwordEnabled && values.password ? values.password : undefined,
    };
    const share = await createShare(data);
    result.value = {
      url: resolveShareUrl((path) => router.resolve(path).href, share.url),
      password: share.password || '',
    };
    created.value = true;
    modalApi.setState({
      confirmText: result.value.password ? '复制链接和分享码' : '复制链接',
    });
    ElMessage.success('创建成功');
  } finally {
    modalApi.unlock();
  }
}

const [Modal, modalApi] = useVbenModal({
  async onConfirm() {
    await (created.value ? copy(shareText.value) : submitForm());
  },
  async onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      target.value = undefined;
      return;
    }
    target.value = modalApi.getData() as ShareTarget;
    created.value = false;
    result.value = { url: '', password: '' };
    modalApi.setState({ confirmText: '创建链接' });
    await formApi.resetForm();
  },
});
</script>

<template>
  <Modal class="w-[520px]" :title="title">
    <Form v-show="!created" class="mx-4" />
    <div v-if="created" class="mx-4 flex flex-col gap-4">
      <div class="flex items-center gap-3">
        <span class="w-[68px] shrink-0 text-right">链接</span>
        <div class="flex w-full gap-2">
          <ElInput :model-value="result.url" readonly />
          <ElButton @click="copy(result.url)">复制</ElButton>
        </div>
      </div>
      <div v-if="result.password" class="flex items-center gap-3">
        <span class="w-[68px] shrink-0 text-right">分享码</span>
        <div class="flex w-full gap-2">
          <ElInput :model-value="result.password" readonly />
          <ElButton @click="copy(result.password)">复制</ElButton>
        </div>
      </div>
      <!-- 二维码：内容同复制的链接，不含分享码；设置了分享码时扫码后仍要输入 -->
      <div class="flex items-start gap-3">
        <span class="w-[68px] shrink-0 text-right">二维码</span>
        <Qrcode :text="result.url" :width="160" />
      </div>
    </div>
  </Modal>
</template>
