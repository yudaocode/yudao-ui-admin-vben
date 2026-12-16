<script setup lang="ts">
import type { XlsxIoMode } from '@vben/plugins/ajreport/runtime';

import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';

import {
  getUniverIoCapabilities,
  importXlsxInBrowser,
  importXlsxOnServer,
  loadUniverSheetsIo,
  XLSX_IO_MODE,
  xlsxIoModeLabel,
} from '@vben/plugins/ajreport/runtime';

import {
  ElButton,
  ElDialog,
  ElMessage,
  ElNotification,
  ElRadio,
  ElRadioGroup,
} from 'element-plus';

import { importDocument } from '#/api/report/ajreport/document';

/**
 * Excel 设计器（经典、工作台）共用的导入 xlsx：选处理方式和文件，解析成功即交给设计器替换整个工作簿，点保存才写库。
 * 资源包开放浏览器处理时（见 getUniverIoCapabilities）先选处理方式，否则直接选文件、服务端处理（同原来）。
 * 1. 从解析开始到设计器挂载完成，loading 为 true：设计器据此禁用保存、导入和切换设计器；设计器正在保存（disabled）时不导入；
 * 2. 解析失败、工作簿在 AJ 里不能正常保存时提示原因，不替换；取消选文件时表格不变；解析期间离开页面或换了路由，结果丢弃，挂载返回时已离开的也不再提示；
 * 3. 浏览器处理没有导入的内容（原生图表等）在替换后用通知列出，不阻塞。解析见运行时的 xlsx-io.ts
 */
defineOptions({ name: 'ReportAjExcelXlsxImportForm' });

const props = defineProps<{
  apply: (snapshot: Record<string, any>) => Promise<boolean>; // 替换工作簿：设计器按快照重建表格，返回是否替换成功；完成前 loading 保持 true
  disabled?: boolean; // 设计器忙（正在保存、表格未就绪）：不能导入
  entry: 'sheets' | 'sheets-workbench'; // 设计器所用的资源包入口：经典设计器 sheets，工作台 sheets-workbench（浏览器处理用它自带的编解码）
}>();

/** 导入进行中（解析、挂载）：设计器的导入按钮显示加载中，并禁用保存、切换设计器 */
const loading = defineModel<boolean>('loading', { default: false });

const route = useRoute();

const fileInputRef = ref<HTMLInputElement>();
const modeVisible = ref(false);
const mode = ref<XlsxIoMode>(XLSX_IO_MODE.SERVER);
const browserCapable = ref(false); // 资源包开放浏览器 XLSX 导入
let unmounted = false; // 页面已离开：解析返回后丢弃

/** 设计器正在保存等不能导入时提示；返回是否可以继续 */
function ensureIdle() {
  if (!props.disabled) {
    return true;
  }
  ElMessage.warning('正在保存或表格还没就绪，请稍后再导入');
  return false;
}

/** 打开导入：可选浏览器处理时先选处理方式（默认服务端），否则直接选文件 */
function open() {
  if (loading.value || !ensureIdle()) {
    return;
  }
  mode.value = XLSX_IO_MODE.SERVER;
  if (browserCapable.value) {
    modeVisible.value = true;
  } else {
    chooseFile();
  }
}

/** 关闭选择框并打开文件选择 */
function chooseFile() {
  modeVisible.value = false;
  fileInputRef.value?.click();
}

/** 按选定的方式解析（不落库），成功即替换工作簿；离开页面、换了路由后返回的结果丢弃 */
async function handleFile(evt: Event) {
  const input = evt.target as HTMLInputElement;
  const file = input.files?.[0];
  // 清空 input，同一个文件可以再次选择
  input.value = '';
  if (!file || loading.value || !ensureIdle()) {
    return;
  }
  if (!/\.xlsx$/i.test(file.name)) {
    ElMessage.error('现在只支持上传xlsx文件');
    return;
  }
  const current = mode.value;
  const path = route.fullPath;
  const stale = () => unmounted || route.fullPath !== path;
  loading.value = true;
  try {
    const { snapshot, warnings } =
      current === XLSX_IO_MODE.BROWSER
        ? await importXlsxInBrowser(
            file,
            await loadUniverSheetsIo(props.entry, 'decodeXlsx'),
          )
        : await importXlsxOnServer(file, importDocument);
    if (stale() || !(await props.apply(snapshot)) || stale()) {
      return;
    }
    ElMessage.success('已导入，点保存才写库');
    if (warnings.length > 0) {
      ElNotification.warning({
        message: `以下内容没有导入：${warnings.join('；')}`,
      });
    }
  } catch (error: unknown) {
    if (stale()) {
      return;
    }
    // 接口错误宿主已提示（业务错误是已提示的普通对象，网络错误是 AxiosError）；
    // 浏览器解析、返回内容解析、合同检查等本地错误在此提示，不自动改用另一种方式
    if (
      error instanceof Error &&
      !(error as { isAxiosError?: boolean }).isAxiosError
    ) {
      ElMessage.error(
        `导入失败（${xlsxIoModeLabel(current)}）：${error.message}`,
      );
    }
  } finally {
    if (!unmounted) {
      loading.value = false;
    }
  }
}

/** 初始化 */
onMounted(async () => {
  const capabilities = await getUniverIoCapabilities(props.entry);
  browserCapable.value = !!capabilities.xlsxImport;
});

/** 卸载 */
onBeforeUnmount(() => {
  unmounted = true;
});

/** 供父组件打开表单弹窗 */
defineExpose({ open });
</script>

<template>
  <ElDialog v-model="modeVisible" title="导入xlsx" width="460px">
    <ElRadioGroup v-model="mode" class="flex flex-col !items-start">
      <ElRadio :value="XLSX_IO_MODE.SERVER">
        服务端处理（默认）：上传到后端，用 POI 解析
      </ElRadio>
      <ElRadio :value="XLSX_IO_MODE.BROWSER">
        浏览器处理：用 yudao-univer 在本地解析，不上传文件
      </ElRadio>
    </ElRadioGroup>
    <div class="text-muted-foreground mt-2.5 text-xs">
      导入会替换整个工作簿，保存才写库
    </div>
    <template #footer>
      <ElButton @click="modeVisible = false">取 消</ElButton>
      <ElButton type="primary" @click="chooseFile">选择文件</ElButton>
    </template>
  </ElDialog>
  <input
    ref="fileInputRef"
    class="hidden"
    type="file"
    accept=".xlsx"
    @change="handleFile"
  />
</template>
