<!-- Word 报表查看器，也供匿名分享页复用 -->
<script lang="ts" setup>
import type { PropType } from 'vue';

import type { AjDocumentDesignRespVO } from '#/api/report/ajreport/document';

import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { useRoute } from 'vue-router';

import { useAccess } from '@vben/access';
import { confirm } from '@vben/common-ui';
import { IconifyIcon } from '@vben/icons';
import {
  AJ_PERMISSION,
  AJ_REPORT_TYPE,
  isAjShareSessionStale,
  isShareAccessRejected,
} from '@vben/plugins/ajreport';
import {
  DOCX_MIME_TYPE,
  getUniverIoCapabilities,
  loadUniverDocsRuntime,
  parseDocSnapshot,
  AjUniverDoc as UniverDoc,
} from '@vben/plugins/ajreport/runtime';
import { download } from '@vben/utils';

import {
  ElButton,
  ElDropdown,
  ElDropdownItem,
  ElDropdownMenu,
  ElForm,
  ElInput,
  ElMessage,
  ElResult,
} from 'element-plus';

import {
  exportDocument,
  getDocumentDesign,
  previewDocument,
  printDocument,
} from '#/api/report/ajreport/document';
import { shareAccessApi } from '#/api/report/ajreport/share/access';

/**
 * Word 报表查看器，也供匿名分享页复用：
 * 传入 shareToken 时使用通用的匿名预览、导出和打印接口，携带 Aj-Share-Token，且不带登录令牌。
 * 正文是服务端按报表编码与查询参数取数、填好数据的文档快照，只读显示；浏览器不取数、不填数。
 * 导出 docx 按次选择：服务端处理（默认）按屏幕上这一版预览的查询参数重新取数生成；浏览器处理只把屏幕上这一版预览编码成 docx。
 * 打印用服务端按同样条件生成的 PDF。预览失败（取数失败或文档没显示出来）时不算这一版，导出、打印仍用上一版成功的预览，没有时不可用。
 */
defineOptions({ name: 'ReportAjWordViewer' });

const props = defineProps({
  // 内嵌查看时填满父容器，独立查看时使用整屏高度
  embedded: { type: Boolean, default: false },
  // 匿名分享访问令牌，传入时使用匿名接口
  shareToken: { type: String, default: '' },
  // 报表编码；不传时取路由参数 reportCode（分享场景由令牌决定报表，可不传）
  reportCode: { type: String, default: '' },
  // 导出文件名（不含扩展名）；分享场景没有报表编码时使用报表名称
  fileName: { type: String, default: '' },
  // 访问令牌被服务端拒绝时，换取新令牌的方法（参数为被拒请求所用的令牌）；换不到会抛错
  refreshToken: {
    type: Function as PropType<(usedToken?: string) => Promise<string>>,
    default: null,
  },
});

const IO_MODE = { SERVER: 'server', BROWSER: 'browser' } as const; // 导出的处理方式

/** 查询表单的一组：数据集编码及其参数 */
interface ParamGroup {
  name: string;
  children: { name: string; value: any }[];
}

type SetParam = Record<string, null | Record<string, any>>;

const route = useRoute();
const { hasAccessByCodes } = useAccess();

const docRef = ref<InstanceType<typeof UniverDoc>>();
const paramGroups = ref<ParamGroup[]>([]); // 查询表单
const collapsed = ref(true); // 默认收起查询栏
const loading = ref(false);
const exporting = ref(false);
const printing = ref(false);
const docxExportCapable = ref(false); // 资源包是否声明浏览器 docx 导出
/**
 * 屏幕上这一版预览：文档创建成功才记下。snapshot 是服务端按权限取数、填好数据的快照，浏览器处理只编码它；
 * setParam 是这一版实际使用的查询参数 { 数据集编码: { 参数名: 值 } }，服务端导出、打印原样回传重新取数。
 * 取数失败时屏幕上还是上一版，保持不变；文档创建失败时屏幕上没有预览，清空
 */
const rendered = shallowRef<null | {
  setParam: SetParam;
  snapshot: Record<string, any>;
}>(null);
// 查询表单对应的查询参数：预览成功时取服务端返回的，首次预览失败时（仅后台）取模板保存的
let setParamObject: SetParam = {};
// 点击“查询”时提交的查询参数（JSON 字符串），首次预览为空，由后端按保存的默认值取数
let setParamText = '';
let printFrame: HTMLIFrameElement | null = null; // 打印用的隐藏 iframe 及其 PDF 地址：下次打印或离开页面时移除、释放
let printUrl = '';
// 页面已离开：之后返回的请求不再渲染、提示、换令牌，打印不再创建 iframe 与 PDF 地址
let unmounted = false;

const currentReportCode = computed(
  () =>
    props.reportCode || (route.query.reportCode as string | undefined) || '',
);
const canExport = computed(
  () => !!props.shareToken || !!currentReportCode.value,
);
// 后台查看：查询或设计权限任一即可
const hasViewPermission = computed(
  () =>
    !!props.shareToken ||
    hasAccessByCodes([
      AJ_PERMISSION.DOCUMENT.query,
      AJ_PERMISSION.DOCUMENT.design,
    ]),
);
const browserExportEnabled = computed(() => docxExportCapable.value); // 浏览器处理：后台与匿名分享相同，以资源包声明的能力为准
const outputReady = computed(() => !loading.value && !!rendered.value); // 导出、打印：查询中、或屏幕上没有成功的预览时不可用

/**
 * 管理端接口的错误已由全局拦截器提示；匿名接口与本地错误需要页面自己提示。
 * 已离开页面、分享会话已中断时不再提示
 */
function shouldNotify(error: unknown) {
  return (
    !unmounted &&
    !isAjShareSessionStale(error) &&
    error instanceof Error &&
    (!!props.shareToken || !(error as { isAxiosError?: boolean }).isAxiosError)
  );
}

/**
 * 匿名请求：被服务端拒绝（isShareAccessRejected：令牌过期、分享撤销）时先换一次新令牌再重试一次；
 * 换不到则由分享页切到失效状态。已离开页面时不再换令牌、不再重试
 */
async function withShareToken<T>(
  request: (token: string) => Promise<T>,
): Promise<T> {
  const usedToken = props.shareToken;
  try {
    return await request(usedToken);
  } catch (error) {
    if (unmounted || !props.refreshToken || !isShareAccessRejected(error)) {
      throw error;
    }
    const token = await props.refreshToken(usedToken);
    if (unmounted) {
      throw error;
    }
    return await request(token);
  }
}

/** 解析 JSON 对象文本；不是对象或解析失败时返回 fallback */
function parseJson<T>(text: string | undefined, fallback: T): T {
  try {
    const value = text ? JSON.parse(text) : null;
    return value && typeof value === 'object' ? value : fallback;
  } catch {
    return fallback;
  }
}

/** 按 setParamObject 渲染查询表单：分组为 null 时同 Excel 查看器，当作没有参数的空分组 */
function renderForm() {
  paramGroups.value = Object.entries(setParamObject).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => ({
      name: paramName,
      value,
    })),
  }));
}

/**
 * 表单值转成提交的参数值（同 Excel 查看器）：数组用英文逗号拼接；undefined 提交空串，保留参数键；
 * null（模板已有的 NULL）原样提交，仍绑定 SQL NULL；其他原样
 */
function toParamValue(value: any) {
  if (Array.isArray(value)) {
    return value.join(',');
  }
  return value === undefined ? '' : value;
}

/**
 * 首次加载与查询共用 loading 互斥：进行中时忽略新的查询，晚返回的旧预览不会覆盖新预览
 */
async function runExclusive(task: () => Promise<unknown>) {
  if (loading.value) {
    return;
  }
  loading.value = true;
  try {
    await task();
  } finally {
    loading.value = false;
  }
}

/** 查询：按表单里的参数重新预览；首次加载或上一次查询未结束时忽略 */
function searchPreview() {
  if (loading.value) {
    return;
  }
  const setParam = Object.fromEntries(
    paramGroups.value.map((group) => [
      group.name,
      Object.fromEntries(
        group.children.map((param) => [param.name, toParamValue(param.value)]),
      ),
    ]),
  );
  setParamText = JSON.stringify(setParam);
  void runExclusive(preview);
}

/**
 * URL 中的查询参数初值（同 Excel 查看器）：只取模板已声明的参数，键为「数据集编码.参数名」或「参数名」，前者优先；
 * 未声明的键忽略。只有后台能读到模板的参数声明，匿名分享不读模板
 */
function buildUrlSetParam(declared: SetParam) {
  const urlValue = (key: string) => {
    if (key === 'reportCode') {
      return undefined;
    }
    const value = route.query[key];
    if (value === null || value === undefined) {
      return undefined;
    }
    return Array.isArray(value)
      ? value.filter((item) => item !== null && item !== undefined).join(',')
      : value;
  };
  let hit = false;
  const setParam = Object.fromEntries(
    Object.entries(declared).map(([setCode, params]) => {
      if (!params) {
        return [setCode, params];
      }
      const merged = { ...params };
      for (const paramName of Object.keys(params)) {
        const value =
          urlValue(`${setCode}.${paramName}`) ?? urlValue(paramName);
        if (value === undefined) {
          continue;
        }
        merged[paramName] = value;
        hit = true;
      }
      return [setCode, merged];
    }),
  );
  return hit ? setParam : null;
}

/**
 * 预览：服务端按报表编码与查询参数取数、填好数据，返回快照后只读显示。
 * 只在 runExclusive 内调用（首次加载、查询），不会并发；每次等待后已离开页面则不再渲染、提示
 *
 * @return 是否预览成功
 */
async function preview() {
  let data: AjDocumentDesignRespVO | null;
  try {
    data = props.shareToken
      ? ((await withShareToken((token) =>
          shareAccessApi.previewShareDocument(token, {
            setParam: setParamText,
          }),
        )) as AjDocumentDesignRespVO | null)
      : await previewDocument({
          reportCode: currentReportCode.value,
          setParam: setParamText,
        });
  } catch (error) {
    // 管理端接口错误宿主已提示；匿名接口的错误在这里提示。屏幕上仍是上一版预览，导出、打印照旧用它
    if (props.shareToken && shouldNotify(error)) {
      ElMessage.error((error as Error).message);
    }
    return false;
  }
  if (unmounted) {
    return false;
  }
  // 接口按库里报表的类型返回内容：不是 Word 报表的快照不能交给文档渲染
  if (data && data.reportType !== AJ_REPORT_TYPE.WORD) {
    ElMessage.error('报表不存在或不是 Word 报表');
    return false;
  }
  let snapshot: null | Record<string, any>;
  try {
    snapshot = data ? parseDocSnapshot(data.content) : null;
  } catch {
    ElMessage.error('报表内容格式不正确，无法显示');
    return false;
  }
  if (!data || !snapshot) {
    ElMessage.warning('报表还没有保存过内容');
    return false;
  }
  // 匿名预览不返回查询参数时没有查询表单，按库里保存的默认值取数（导出、打印回传空对象）
  const setParam: SetParam =
    data.setParam === undefined ? {} : parseJson(data.setParam, {});
  if (data.setParam !== undefined) {
    setParamObject = setParam;
    renderForm();
  }
  const doc = docRef.value;
  if (!doc) {
    return false;
  }
  try {
    await doc.create(snapshot, { mode: 'view' });
  } catch (error) {
    // 加载失败时 UniverDoc 已在组件内给出提示；旧文档已销毁，屏幕上没有预览，导出、打印不可用
    console.error(error);
    rendered.value = null;
    return false;
  }
  if (unmounted) {
    return false;
  }
  rendered.value = { snapshot, setParam };
  return true;
}

/**
 * 读取模板保存的查询参数作为查询表单（仅后台，get 查询或设计权限都可访问）；匿名分享不读模板
 *
 * @param mergeUrl 是否按已声明的参数合并 URL 初值，作为首次预览的查询参数
 * @return 是否读到了模板
 */
async function loadTemplate(mergeUrl: boolean) {
  if (props.shareToken) {
    return false;
  }
  let detail: AjDocumentDesignRespVO | null;
  try {
    detail = await getDocumentDesign(currentReportCode.value);
  } catch {
    // 接口错误宿主已提示；读不到模板时照常按保存的默认值预览
    return false;
  }
  if (unmounted || !detail || detail.reportType !== AJ_REPORT_TYPE.WORD) {
    return false;
  }
  setParamObject = parseJson(detail.setParam, {});
  const urlSetParam = mergeUrl ? buildUrlSetParam(setParamObject) : null;
  if (urlSetParam) {
    setParamObject = urlSetParam;
    setParamText = JSON.stringify(urlSetParam);
  }
  renderForm();
  return true;
}

/**
 * 打开页面（同 Excel 查看器）：URL 带了查询参数时（仅后台），先读模板、按已声明的参数合并 URL 初值，再做首次预览；
 * 首次预览失败（如必填参数没有默认值）时，读模板渲染查询表单并展开，供修改参数后重查。
 * 整个过程持有 loading 互斥，期间的查询被忽略
 */
function loadInitial() {
  return runExclusive(async () => {
    const templateLoaded =
      !props.shareToken &&
      Object.keys(route.query).some((key) => key !== 'reportCode') &&
      (await loadTemplate(true));
    if ((await preview()) || unmounted) {
      return;
    }
    if (
      (templateLoaded || (await loadTemplate(false))) &&
      paramGroups.value.length > 0
    ) {
      collapsed.value = false;
    }
  });
}

/** 导出文件名 */
function exportFileName(ext: string) {
  return (currentReportCode.value || props.fileName || 'report') + ext;
}

/** 导出 docx：服务端按屏幕上这一版预览的查询参数重新取数生成；浏览器只编码当前预览快照。失败时明确提示，不自动换另一种方式 */
async function handleExport(mode: string) {
  exporting.value = true;
  try {
    let blob: Blob;
    const current = rendered.value;
    if (!current) {
      throw new Error('还没有预览结果，请先查询');
    }
    if (mode === IO_MODE.BROWSER) {
      const snapshot = current.snapshot;
      const runtime = await loadUniverDocsRuntime();
      const report = runtime.io.inspectDocx(snapshot);
      const confirmed = await confirm({
        title: '浏览器处理导出',
        content:
          `浏览器处理只把当前预览（${(report.snapshotByteSize / 1024).toFixed(1)} KiB，表格 ${report.tableCount}、图片 ${report.imageCount}、页眉 ${report.headerCount}、页脚 ${report.footerCount}）编码成 docx，不重新取数；` +
          '复杂样式、多组页眉页脚、浮动对象的保真度不如服务端，要保真请用服务端处理。继续吗？',
      }).then(
        () => true,
        () => false,
      );
      // 取消确认时不提示；确认期间离开页面（换页、分享失效）时不下载；预览已换版时不编码旧快照
      if (!confirmed || unmounted) {
        return;
      }
      if (!outputReady.value || rendered.value !== current) {
        throw new Error('预览已经更新，请重新导出');
      }
      blob = new Blob([runtime.io.encodeDocx(snapshot)], {
        type: DOCX_MIME_TYPE,
      });
    } else {
      const data = { setParam: JSON.stringify(current.setParam) };
      blob = props.shareToken
        ? await withShareToken((token) =>
            shareAccessApi.exportShareDocument(token, data),
          )
        : await exportDocument({
            reportCode: currentReportCode.value,
            ...data,
          });
    }
    download.file(blob, exportFileName('.docx'), DOCX_MIME_TYPE);
  } catch (error: any) {
    if (shouldNotify(error)) {
      const tip = mode === IO_MODE.BROWSER ? '；可以改用服务端处理再试' : '';
      ElMessage.error(`导出失败：${error.message}${tip}`);
    }
  } finally {
    exporting.value = false;
  }
}

/** 移除打印用的 iframe，释放 PDF 地址 */
function removePrintFrame() {
  printFrame?.remove();
  printFrame = null;
  if (printUrl) {
    URL.revokeObjectURL(printUrl);
  }
  printUrl = '';
}

/**
 * 打印：服务端按屏幕上这一版预览的查询参数重新取数，用同一份填好数据的文档生成 PDF，载入隐藏 iframe 后打开浏览器的打印预览；
 * 浏览器不允许在 iframe 里打印 PDF 时，改为新窗口打开，由用户在 PDF 查看器里打印（同 Excel 查看器）
 */
async function handlePrint() {
  printing.value = true;
  try {
    const current = rendered.value;
    if (!current) {
      throw new Error('还没有预览结果，请先查询');
    }
    const data = { setParam: JSON.stringify(current.setParam) };
    const blob = props.shareToken
      ? await withShareToken((token) =>
          shareAccessApi.printShareDocument(token, data),
        )
      : await printDocument({ reportCode: currentReportCode.value, ...data });
    if (unmounted) {
      return;
    }
    removePrintFrame();
    printUrl = URL.createObjectURL(
      new Blob([blob], { type: 'application/pdf' }),
    );
    const frame = document.createElement('iframe');
    frame.style.cssText =
      'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    frame.addEventListener('load', () => {
      try {
        frame.contentWindow!.focus();
        frame.contentWindow!.print();
      } catch {
        // 未传 noopener，返回 null 即新窗口被浏览器拦截
        if (!window.open(printUrl, '_blank')) {
          ElMessage.warning('浏览器阻止了新窗口，请允许弹出窗口后重试');
        }
      }
    });
    frame.src = printUrl;
    document.body.append(frame);
    printFrame = frame;
  } catch (error: any) {
    if (shouldNotify(error)) {
      ElMessage.error(`打印失败：${error.message}`);
    }
  } finally {
    printing.value = false;
  }
}

/** 按选中的格式导出 */
function handleExportMenu(command: number | string) {
  void handleExport(String(command));
}

/** 初始化 */
onMounted(() => {
  if (!hasViewPermission.value) {
    return;
  }
  // 资源包能力只决定导出菜单是否提供浏览器处理，与首次预览并行：资源地址慢时不拖住预览
  void getUniverIoCapabilities('docs').then((capabilities) => {
    if (!unmounted) {
      docxExportCapable.value = !!capabilities.docxExport;
    }
  });
  void loadInitial();
});

/** 卸载 */
onBeforeUnmount(() => {
  unmounted = true;
  removePrintFrame();
});
</script>

<template>
  <div
    class="bg-background flex w-full flex-col overflow-hidden"
    :class="embedded ? 'h-full' : 'h-screen'"
  >
    <ElResult
      v-if="!hasViewPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有查看该 Word 报表的权限（${AJ_PERMISSION.DOCUMENT.query}），请联系管理员`"
    />
    <template v-else>
      <div
        class="border-border flex h-9 flex-none items-center overflow-x-auto overflow-y-hidden border-b px-3"
      >
        <ElButton
          v-if="paramGroups.length > 0"
          class="mr-4"
          type="primary"
          link
          size="small"
          @click="collapsed = !collapsed"
        >
          <IconifyIcon
            :icon="collapsed ? 'ep:d-arrow-right' : 'ep:d-arrow-left'"
            class="mr-1 inline-block"
          />
          查询条件
        </ElButton>
        <!-- 导出 docx：浏览器处理只在资源包声明支持时出现（后台、匿名分享相同）；默认服务端 -->
        <ElDropdown
          v-if="canExport && browserExportEnabled"
          trigger="click"
          :disabled="exporting || !outputReady"
          @command="handleExportMenu"
        >
          <ElButton
            class="mr-4"
            type="primary"
            link
            size="small"
            :loading="exporting"
            :disabled="!outputReady"
          >
            <IconifyIcon icon="ep:download" class="mr-1 inline-block" />
            导出docx
            <IconifyIcon icon="ep:arrow-down" class="ml-0.5 inline-block" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem :command="IO_MODE.SERVER">
                服务端处理（默认）：按当前查询条件重新取数生成
              </ElDropdownItem>
              <ElDropdownItem :command="IO_MODE.BROWSER" :disabled="!rendered">
                浏览器处理：把当前预览编码成 docx，不重新取数
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
        <ElButton
          v-else-if="canExport"
          class="mr-4"
          type="primary"
          link
          size="small"
          :loading="exporting"
          :disabled="!outputReady"
          @click="handleExport(IO_MODE.SERVER)"
        >
          <IconifyIcon icon="ep:download" class="mr-1 inline-block" />
          导出docx
        </ElButton>
        <!-- 打印：服务端用同一份填好数据的文档生成 PDF，在浏览器打印预览里打印 -->
        <ElButton
          v-if="canExport"
          class="mr-4"
          type="primary"
          link
          size="small"
          :loading="printing"
          :disabled="!outputReady"
          @click="handlePrint"
        >
          <IconifyIcon icon="ep:printer" class="mr-1 inline-block" />
          打印
        </ElButton>
        <span class="text-muted-foreground ml-auto truncate text-xs">
          只读预览
        </span>
      </div>
      <div class="relative flex min-h-0 flex-auto">
        <!-- 查询栏：参数来自服务端返回的查询参数（数据集声明的参数） -->
        <div
          v-if="paramGroups.length > 0"
          class="bg-card box-border text-sm transition-all duration-200 ease-in-out"
          :class="
            collapsed
              ? 'w-0 flex-none overflow-hidden p-0'
              : 'border-border w-[200px] flex-none overflow-y-auto border-r p-5 shadow-md'
          "
        >
          <ElForm @submit.prevent>
            <h2 class="text-sm leading-[30px]">查询条件</h2>
            <div v-for="group in paramGroups" :key="group.name">
              <h4 class="text-xs">{{ group.name }}</h4>
              <div
                v-for="param in group.children"
                :key="param.name"
                class="mb-2.5 text-xs"
              >
                <label class="leading-5">{{ param.name }}：</label>
                <ElInput v-model="param.value" />
              </div>
            </div>
            <ElButton class="w-full" :loading="loading" @click="searchPreview">
              查询
            </ElButton>
          </ElForm>
        </div>
        <div class="relative min-w-0 flex-auto">
          <UniverDoc ref="docRef" />
        </div>
      </div>
    </template>
  </div>
</template>
