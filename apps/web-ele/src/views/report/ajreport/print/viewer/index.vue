<!-- 打印模板预览页，也供匿名分享页复用 -->
<script lang="ts" setup>
import type { PropType } from 'vue';

import type { PrintContent } from '@vben/plugins/ajreport';
import type {
  PrintDataSetMode,
  PrintSampleData,
} from '@vben/plugins/ajreport/runtime';

import type { AjDataSetCodeRespVO } from '#/api/report/ajreport/data-set';
import type { AjPrintRespVO } from '#/api/report/ajreport/print';

import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';
import { useRoute } from 'vue-router';

import { useAccess } from '@vben/access';
import { IconifyIcon } from '@vben/icons';
import {
  AJ_PERMISSION,
  isAjShareSessionStale,
  isShareAccessRejected,
  validatePrintContent,
} from '@vben/plugins/ajreport';
import {
  buildPrintDataSetData,
  parsePrintSample,
  PRINT_DATA_SET_MODES,
  AjPrintPreview as PrintPreview,
  summarizePrintSample,
} from '@vben/plugins/ajreport/runtime';
import { parseId } from '@vben/utils';

import {
  ElAlert,
  ElButton,
  ElEmpty,
  ElForm,
  ElFormItem,
  ElInput,
  ElMessage,
  ElRadio,
  ElRadioButton,
  ElRadioGroup,
  ElResult,
} from 'element-plus';

import {
  getPrint,
  getPrintData,
  getPrintDataSet,
} from '#/api/report/ajreport/print';
import { shareAccessApi } from '#/api/report/ajreport/share/access';

/**
 * 打印模板的预览页（隐藏路由 /report/aj/print/viewer?id=）：需要模板查询或设计权限。
 * 数据两种来源：模板关联了数据集时，按模板已保存的关联与页面上的查询条件由服务端取数（不能换数据集）；
 * 或页面里的样例 JSON（不保存、不发后端）。同一份数据交给 HiPrint 预览、打印、下载 PDF；运行时取部署配置，未配置时拒绝加载。
 * 也供匿名分享页复用：传入 shareToken 时凭令牌取模板版式和数据（服务端按模板关联的数据集取数，单份方式），
 * 只读：不显示侧栏（样例、查询条件、打印方式），只提供浏览器打印；没有关联数据集或数据为空时用空数据展示版式。
 */
defineOptions({ name: 'ReportAjPrintViewer' });

const props = defineProps({
  // 匿名分享访问令牌，传入时使用匿名接口、只读展示
  shareToken: { type: String, default: '' },
  // 模板名称（分享信息里的报表名称），取到模板前先显示
  fileName: { type: String, default: '' },
  // 访问令牌被服务端拒绝时，换取新令牌的方法（参数为被拒请求所用的令牌）；换不到会抛错
  refreshToken: {
    type: Function as PropType<(usedToken?: string) => Promise<string>>,
    default: null,
  },
});

const SOURCE = { DATA_SET: 'dataSet', SAMPLE: 'sample' } as const; // 数据来源

const route = useRoute();
const { hasAccessByCodes } = useAccess();

const shareName = ref(props.fileName); // 分享：模板名称，取到模板后换成服务端返回的

const template = ref<AjPrintRespVO>();
const content = ref<PrintContent>();
const data = ref<PrintSampleData>();
const loadError = ref('');
const sampleText = ref('{}');
const previewLoading = ref(false);
const pdfLoading = ref(false);
const rendered = ref(false);
const renderKey = ref(0);
const state = ref<{ pageCount: number }>();
const previewRef = ref<InstanceType<typeof PrintPreview>>();
const source = ref<(typeof SOURCE)[keyof typeof SOURCE]>(SOURCE.SAMPLE);
const dataSet = ref<AjDataSetCodeRespVO | null>(null); // 模板关联的数据集：字段、查询参数
const dataSetLoading = ref(false);
const dataSetParams = ref<
  { description?: string; name: string; required?: boolean; value: string }[]
>([]);
const dataSetMode = ref<PrintDataSetMode>('single');
const emptyResult = ref(false); // 上一次查询没有数据
let unmounted = false; // 页面已离开：之后返回的请求不再更新页面、不再换令牌
// 当前模板的请求（模板、数据集、取数、PDF）：换模板或离开页面时作废，之前的请求返回后丢弃（不中止底层请求）
let loadAbort = new AbortController();

// 后台预览：模板查询或设计权限任一即可；匿名分享凭令牌
const hasViewPermission = computed(
  () =>
    !!props.shareToken ||
    hasAccessByCodes([AJ_PERMISSION.PRINT.query, AJ_PERMISSION.PRINT.design]),
);
const title = computed(() => {
  if (props.shareToken) {
    return shareName.value || '打印模板';
  }
  return template.value
    ? `${template.value.name}（${template.value.code}）`
    : '打印模板预览';
});
const rowSummary = computed(() => summarizePrintSample(data.value));
const dataSetReady = computed(
  () =>
    source.value !== SOURCE.DATA_SET ||
    (!dataSetLoading.value && !!dataSet.value),
); // 按数据集取数时需等数据集加载完且可用；样例 JSON 不受影响

/** 样例、查询条件变化或解析失败时清掉旧预览，避免打印、下载的不是当前数据 */
function clearPreview() {
  data.value = undefined;
  rendered.value = false;
  state.value = undefined;
  emptyResult.value = false;
}

/** 换模板：清掉旧模板的版式、数据集、样例与预览，回到刚打开时的状态 */
function resetTemplate() {
  // 旧模板未触发的 PDF 下载一并取消，避免误以为是新模板的文件
  previewRef.value?.cancelPdf();
  clearPreview();
  template.value = undefined;
  content.value = undefined;
  loadError.value = '';
  sampleText.value = '{}';
  previewLoading.value = false;
  pdfLoading.value = false;
  source.value = SOURCE.SAMPLE;
  dataSet.value = null;
  dataSetLoading.value = false;
  dataSetParams.value = [];
  dataSetMode.value = 'single';
}

/** 加载模板关联的数据集：查询条件的默认值为数据集的示例值 */
async function loadDataSet(id: number) {
  const signal = loadAbort.signal;
  dataSetLoading.value = true;
  try {
    const result = (await getPrintDataSet(id)) || null;
    if (signal.aborted) {
      return;
    }
    dataSet.value = result;
    dataSetParams.value = (result?.dataSetParams || []).map((param) => ({
      name: param.name,
      value: param.sampleValue ?? '',
      description: param.description,
      required: param.required,
    }));
  } catch {
    if (!signal.aborted) {
      dataSet.value = null; // 接口错误宿主已提示
    }
  } finally {
    if (!signal.aborted) {
      dataSetLoading.value = false;
    }
  }
}

/**
 * 按模板关联的数据集取数：数据集只由服务端按模板确定，这里只传查询条件；
 * 带上打开时的版本号，模板在别处被修改（如改绑数据集）后服务端拒绝，提示重新打开，不按旧版式取新数据
 */
async function fetchDataSetData() {
  const setCode = template.value!.setCode!;
  const values = Object.fromEntries(
    dataSetParams.value.map((param) => [param.name, param.value]),
  );
  const rows = await getPrintData({
    id: template.value!.id!,
    version: template.value!.version ?? 0,
    setParam: JSON.stringify({ [setCode]: values }),
  });
  return buildPrintDataSetData(rows, dataSetMode.value);
}

/** 加载模板 */
async function loadTemplate() {
  loadAbort.abort();
  loadAbort = new AbortController();
  const signal = loadAbort.signal;
  const id = parseId(route.query.id);
  if (!id) {
    loadError.value = '缺少模板编号';
    return;
  }
  try {
    const result = await getPrint(id);
    if (signal.aborted) {
      return;
    }
    if (!result) {
      loadError.value = '打印模板不存在';
      return;
    }
    template.value = result;
    // 关联了数据集时默认按数据集取数
    if (result.setCode) {
      source.value = SOURCE.DATA_SET;
      void loadDataSet(id);
    }
    // 校验内容：不合法时在侧栏提示，不渲染
    content.value = validatePrintContent(JSON.parse(result.content || '{}'));
  } catch (error: any) {
    if (signal.aborted) {
      return;
    }
    loadError.value = `模板内容无法预览：${error?.message || String(error)}`;
  }
}

/** 预览：按数据集取数，或按样例 */
async function handlePreview() {
  if (
    !template.value ||
    !content.value ||
    previewLoading.value ||
    pdfLoading.value
  ) {
    return;
  }
  if (!dataSetReady.value) {
    return;
  }
  // 先清掉旧预览，样例不合法时提示原因
  clearPreview();
  let sample: PrintSampleData | undefined;
  if (source.value === SOURCE.SAMPLE) {
    try {
      sample = parsePrintSample(sampleText.value);
    } catch (error: any) {
      ElMessage.error(error?.message || String(error));
      return;
    }
  }
  const signal = loadAbort.signal;
  previewLoading.value = true;
  try {
    // 数据集：取数失败时接口错误宿主已提示；没有数据时不渲染，提示调整查询条件
    if (source.value === SOURCE.DATA_SET) {
      sample = await fetchDataSetData();
      if (signal.aborted) {
        return;
      }
      if (!sample) {
        emptyResult.value = true;
        ElMessage.warning('查询结果为空，没有可打印的数据');
        return;
      }
    }
    data.value = sample;
    renderKey.value++;
    await nextTick();
    await previewRef.value?.render();
  } catch {
    // 取数的接口错误宿主已提示
  } finally {
    if (!signal.aborted) {
      previewLoading.value = false;
    }
  }
}

/**
 * 匿名请求：被服务端拒绝（isShareAccessRejected）时先换一次新令牌再重试一次；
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

/** 分享：加载模板版式，模板关联了数据集时再取数（单份方式），然后渲染；没有数据时用空数据展示版式 */
async function loadShare() {
  previewLoading.value = true;
  loadError.value = '';
  clearPreview();
  content.value = undefined;
  try {
    const print = await withShareToken((token) =>
      shareAccessApi.getSharePrint(token),
    );
    if (unmounted) {
      return;
    }
    if (!print || !print.content) {
      loadError.value = '打印模板不存在或还没有保存过内容';
      return;
    }
    if (print.reportName) {
      shareName.value = print.reportName;
    }
    let validated: PrintContent;
    try {
      validated = validatePrintContent(JSON.parse(print.content));
    } catch (error: any) {
      loadError.value = `模板内容无法预览：${error?.message || String(error)}`;
      return;
    }
    let rows: Record<string, any>[] = [];
    if (print.dataSetBound) {
      rows = await withShareToken((token) =>
        shareAccessApi.getSharePrintData(token, {}),
      );
      if (unmounted) {
        return;
      }
    }
    const built = buildPrintDataSetData(rows, 'single');
    emptyResult.value = !built;
    content.value = validated;
    data.value = built ?? {};
    renderKey.value++;
    await nextTick();
    await previewRef.value?.render();
  } catch (error: any) {
    // 已离开页面、分享会话已中断：分享页已切状态，不再更新
    if (unmounted || isAjShareSessionStale(error)) {
      return;
    }
    loadError.value = error?.message || '打印模板加载失败';
  } finally {
    previewLoading.value = false;
  }
}

/** 渲染完成：记录页数，放开打印与下载 */
function handleRendered(value: { pageCount: number }) {
  state.value = value;
  rendered.value = true;
}

/** 渲染失败：错误由预览组件展示，这里只禁用打印与下载 */
function handleError() {
  rendered.value = false;
}

/** 浏览器打印：未完成预览或上一次打印未结束时提示 */
function handlePrint() {
  if (!previewRef.value?.print()) {
    ElMessage.warning('请先完成预览，或等待上一次打印结束');
  }
}

/** 下载 PDF：点击时才加载 jspdf、canvg（PDF 专用宿主 iframe） */
async function handleDownloadPdf() {
  if (!previewRef.value || !template.value) {
    return;
  }
  const signal = loadAbort.signal;
  pdfLoading.value = true;
  try {
    const result = await previewRef.value.downloadPdf(template.value.code);
    // 生成期间换了模板：换模板时已取消未触发的下载，这里不再提示
    if (signal.aborted) {
      return;
    }
    const failedCount = result?.failedImages?.length || 0;
    if (failedCount > 0) {
      // 只提示数量，不展示图片地址
      ElMessage.warning(
        `PDF 已生成，但有 ${failedCount} 张受信图片未能读取，未写进 PDF`,
      );
    } else {
      ElMessage.success('PDF 已生成');
    }
  } catch (error: any) {
    if (!signal.aborted) {
      ElMessage.error(`下载 PDF 失败：${error?.message || String(error)}`);
    }
  } finally {
    if (!signal.aborted) {
      pdfLoading.value = false;
    }
  }
}

/** 初始化：分享按令牌加载，后台按路由的模板编号加载 */
onMounted(() => {
  if (!hasViewPermission.value) {
    return;
  }
  void (props.shareToken ? loadShare() : loadTemplate());
});

/** 同一标签页改 query.id（含浏览器前进、后退）时组件复用、不重新挂载：清掉旧模板后按新编号重新加载 */
watch(
  () => route.query.id,
  () => {
    if (props.shareToken || !hasViewPermission.value) {
      return;
    }
    resetTemplate();
    void loadTemplate();
  },
);

onBeforeUnmount(() => {
  unmounted = true;
  loadAbort.abort();
});
</script>

<template>
  <div class="bg-muted flex h-screen flex-col">
    <ElResult
      v-if="!hasViewPermission"
      class="w-full"
      icon="warning"
      title="无权限"
      :sub-title="`您没有预览该打印模板的权限（${AJ_PERMISSION.PRINT.query}），请联系管理员`"
    />
    <template v-else>
      <div
        class="bg-background border-border flex h-[52px] flex-none items-center justify-between border-b px-4"
      >
        <div class="flex items-center text-[15px] font-semibold">
          <IconifyIcon icon="ep:printer" class="mr-1.5 inline-block" />
          <span>{{ title }}</span>
        </div>
        <div class="flex items-center gap-2">
          <ElButton
            v-if="!shareToken"
            :disabled="!content || !dataSetReady"
            :loading="previewLoading"
            type="primary"
            @click="handlePreview"
          >
            <IconifyIcon icon="ep:refresh" class="mr-1 inline-block" />
            {{ source === SOURCE.DATA_SET ? '查询并预览' : '按样例预览' }}
          </ElButton>
          <ElButton
            :disabled="!rendered || previewLoading"
            @click="handlePrint"
          >
            <IconifyIcon icon="ep:printer" class="mr-1 inline-block" />
            浏览器打印
          </ElButton>
          <ElButton
            v-if="!shareToken"
            :disabled="!rendered || previewLoading"
            :loading="pdfLoading"
            @click="handleDownloadPdf"
          >
            <IconifyIcon icon="ep:download" class="mr-1 inline-block" />
            下载 PDF
          </ElButton>
        </div>
      </div>
      <div class="flex min-h-0 flex-1">
        <div
          v-if="!shareToken"
          class="bg-background border-border w-[300px] flex-none overflow-auto border-r px-4 py-3"
        >
          <ElAlert
            :closable="false"
            v-if="loadError"
            type="error"
            :title="loadError"
            show-icon
            class="mb-3"
          />
          <template v-if="template">
            <!-- 数据来源：模板关联了数据集时默认按数据集取数，样例 JSON 试打照常可用 -->
            <ElRadioGroup
              v-if="template.setCode"
              v-model="source"
              size="small"
              :disabled="previewLoading || pdfLoading"
              @change="clearPreview"
            >
              <ElRadioButton :value="SOURCE.DATA_SET">数据集</ElRadioButton>
              <ElRadioButton :value="SOURCE.SAMPLE">样例 JSON</ElRadioButton>
            </ElRadioGroup>
            <template v-if="source === SOURCE.DATA_SET">
              <div class="text-muted-foreground mb-1 mt-3 text-xs">数据集</div>
              <div class="break-all text-[13px]">
                {{
                  dataSet
                    ? `${dataSet.name}（${dataSet.code}）`
                    : template.setCode
                }}
              </div>
              <ElAlert
                :closable="false"
                v-if="!dataSetLoading && !dataSet"
                type="warning"
                title="关联的数据集不存在（可能已删除），请在设计器里重新选择"
                show-icon
                class="mt-2"
              />
              <template v-if="dataSetParams.length > 0">
                <div class="text-muted-foreground mb-1 mt-3 text-xs">
                  查询条件
                </div>
                <ElForm label-position="top" size="small" @submit.prevent>
                  <ElFormItem
                    v-for="param in dataSetParams"
                    :key="param.name"
                    :label="
                      param.description
                        ? `${param.name}（${param.description}）`
                        : param.name
                    "
                    :required="param.required"
                    class="!mb-2"
                  >
                    <ElInput
                      v-model="param.value"
                      :disabled="previewLoading || pdfLoading"
                      @input="clearPreview"
                    />
                  </ElFormItem>
                </ElForm>
              </template>
              <div class="text-muted-foreground mb-1 mt-3 text-xs">
                打印方式
              </div>
              <ElRadioGroup
                v-model="dataSetMode"
                class="flex flex-col !items-start"
                :disabled="previewLoading || pdfLoading"
                @change="clearPreview"
              >
                <ElRadio
                  v-for="item in PRINT_DATA_SET_MODES"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.label }}
                </ElRadio>
              </ElRadioGroup>
            </template>
            <template v-else>
              <div class="text-muted-foreground mb-1 mt-3 text-xs">
                样例
                JSON（对象为单份，对象数组为批量；只在本页使用，不保存、不发后端）
              </div>
              <!-- 预览渲染、PDF 生成期间暂时禁用编辑：进行中的任务不能被中途取消，避免改了样例后旧任务结束时误解锁 -->
              <ElInput
                v-model="sampleText"
                type="textarea"
                :rows="12"
                :disabled="previewLoading || pdfLoading"
                @input="clearPreview"
              />
            </template>
            <div class="text-muted-foreground mb-1 mt-3 text-xs">
              {{ source === SOURCE.DATA_SET ? '查询结果' : '样例数据' }}
            </div>
            <div class="break-all text-[13px]">
              {{ emptyResult ? '查询结果为空' : rowSummary || '-' }}
            </div>
            <div class="text-muted-foreground mb-1 mt-3 text-xs">页数</div>
            <div class="break-all text-[13px]">
              {{ state?.pageCount ?? '-' }}
            </div>
            <div class="text-muted-foreground mt-4 text-xs leading-relaxed">
              {{
                source === SOURCE.DATA_SET
                  ? '按模板已保存的数据集与左侧查询条件取数；预览、打印、下载 PDF 用同一次查询结果，改了条件需重新预览。'
                  : '预览、打印、下载 PDF 用同一份样例数据，不向后端取数。'
              }}
              浏览器打印无法得知用户是否真的打印；下载的 PDF
              是栅格图片，文字不可选。
            </div>
          </template>
        </div>
        <div class="relative flex min-w-0 flex-1 flex-col p-3">
          <div
            v-if="!!shareToken && previewLoading"
            v-loading="true"
            class="bg-background/60 absolute inset-0 z-10"
          ></div>
          <!-- 分享：没有侧栏，加载失败、没有数据的提示放在预览上方 -->
          <template v-if="shareToken">
            <ElAlert
              :closable="false"
              v-if="loadError"
              class="mb-3"
              type="error"
              :title="loadError"
              show-icon
            >
              <template #default>
                <ElButton size="small" type="primary" plain @click="loadShare">
                  重试
                </ElButton>
              </template>
            </ElAlert>
            <ElAlert
              :closable="false"
              v-else-if="emptyResult"
              class="mb-3"
              type="info"
              title="没有可展示的数据，当前只显示模板版式"
              show-icon
            />
          </template>
          <PrintPreview
            v-if="content && data"
            ref="previewRef"
            :key="renderKey"
            class="min-h-0 flex-1"
            :content="content"
            :data="data"
            @rendered="handleRendered"
            @error="handleError"
          />
          <div
            v-else-if="!shareToken"
            class="flex flex-1 items-center justify-center"
          >
            <ElEmpty
              :description="
                source === SOURCE.DATA_SET
                  ? emptyResult
                    ? '查询结果为空，没有可打印的数据，请调整查询条件'
                    : '填写左侧查询条件后点击「查询并预览」'
                  : '编辑左侧样例 JSON 后点击「按样例预览」'
              "
            />
          </div>
        </div>
      </div>
    </template>
  </div>
</template>
