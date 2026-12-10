<script lang="ts" setup>
import type Barcode from './barcode.vue';

import type { MesWmBarcodeRespVO } from '#/api/mes/wm/barcode';

import { ref } from 'vue';

import {
  ElButton,
  ElDialog,
  ElEmpty,
  ElMessage,
  ElTooltip,
} from 'element-plus';

import { createBarcode, getBarcodeByBusiness } from '#/api/mes/wm/barcode';
import { useDescription } from '#/components/description';
import { BizPrintDialog } from '#/views/report/ajreport/print/components';

import { useBarcodeDetailSchema } from '../data';
import MesWmBarcode from './barcode.vue';
import { buildBarcodePrintData } from './print-data';

defineOptions({ name: 'MesWmBarcodeDetail' });

const open = ref(false);
const barcodeRef = ref<InstanceType<typeof Barcode>>();
const barcodeData = ref<Partial<MesWmBarcodeRespVO>>({});
const templatePrintRef = ref<InstanceType<typeof BizPrintDialog>>();

const [Descriptions] = useDescription({
  border: true,
  column: 1,
  schema: useBarcodeDetailSchema(),
});

/** 打开条码弹窗 */
function openModal(row: Partial<MesWmBarcodeRespVO>) {
  open.value = true;
  barcodeData.value = { ...row };
}

/** 按业务对象加载条码并打开弹窗 */
async function openByBusiness(
  bizId: number,
  bizType: number,
  bizCode?: string,
  bizName?: string,
) {
  open.value = true;
  try {
    const data = await getBarcodeByBusiness(bizType, bizId);
    barcodeData.value = data || {
      bizCode,
      bizId,
      bizName,
      bizType,
      content: '',
    };
    if (!data) {
      ElMessage.warning('未找到对应条码数据');
    }
  } catch {
    barcodeData.value = { bizCode, bizId, bizName, bizType, content: '' };
    ElMessage.error('加载条码数据失败');
  }
}

/** 转义 HTML 特殊字符 */
function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/** 模板打印：用弹窗里已加载的条码数据构造打印数据，按绑定的模板编码自动预览 */
function handleTemplatePrint() {
  templatePrintRef.value?.open(
    buildBarcodePrintData(barcodeData.value),
    barcodeData.value.printTemplateCode!,
  );
}

/** 打印条码：条码配置绑定了打印模板时按模板打印，否则走原条码打印 */
function handlePrint() {
  // 情况一：条码配置绑定了打印模板，按模板打印
  if (barcodeData.value.printTemplateCode && barcodeData.value.content) {
    handleTemplatePrint();
    return;
  }
  // 情况二：未绑定（或条码未生成），走原条码打印
  const base64 = barcodeRef.value?.getImageBase64();
  if (!base64) {
    ElMessage.warning('条码生成失败，无法打印');
    return;
  }
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    ElMessage.error('无法打开打印窗口，请检查浏览器设置');
    return;
  }
  printWindow.document.write(`<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>打印条码</title>
<style>*{margin:0;padding:0}body{font-family:Arial,sans-serif;padding:20px}.print-container{text-align:center}.barcode-img{max-width:100%;margin:20px 0}.info{margin-top:20px;text-align:left;font-size:12px}.info p{margin:5px 0}@media print{body{padding:0}.print-container{padding:20px}}</style>
</head><body><div class="print-container">
<img src="${base64}" class="barcode-img" alt="条码" />
<div class="info">
<p><strong>业务编码:</strong> ${escapeHtml(barcodeData.value.bizCode || '')}</p>
<p><strong>业务名称:</strong> ${escapeHtml(barcodeData.value.bizName || '')}</p>
<p><strong>条码内容:</strong> ${escapeHtml(barcodeData.value.content || '')}</p>
</div></div></body></html>`);
  printWindow.document.close();
  printWindow.addEventListener('load', () => {
    setTimeout(() => printWindow.print(), 500);
  });
}

/** 下载条码图片 */
function handleDownload() {
  const base64 = barcodeRef.value?.getImageBase64();
  if (!base64) {
    ElMessage.warning('条码生成失败，无法下载');
    return;
  }
  const link = document.createElement('a');
  link.href = base64;
  link.download = `barcode_${barcodeData.value.bizCode || 'unknown'}_${Date.now()}.png`;
  link.click();
  ElMessage.success('下载成功');
}

/** 生成条码 */
async function handleGenerate() {
  const { bizCode, bizId, bizName, bizType } = barcodeData.value;
  if (!bizType || !bizId) {
    ElMessage.warning('缺少业务类型或业务编号，无法生成条码');
    return;
  }
  await createBarcode({
    bizCode: bizCode || '',
    bizId,
    bizName: bizName || '',
    bizType,
  });
  ElMessage.success('条码生成成功');
  const data = await getBarcodeByBusiness(bizType, bizId);
  if (data) {
    barcodeData.value = { ...data };
  }
}

defineExpose({ open: openModal, openByBusiness });
</script>

<template>
  <ElDialog
    v-model="open"
    title="查看条码"
    width="500px"
    :append-to-body="true"
  >
    <div>
      <div
        class="mb-5 flex min-h-50 items-center justify-center rounded bg-gray-100 p-5"
      >
        <div
          v-if="barcodeData.content"
          class="flex items-center justify-center"
        >
          <MesWmBarcode
            ref="barcodeRef"
            :content="barcodeData.content"
            :format="barcodeData.format"
            :height="150"
            :width="400"
          />
        </div>
        <ElEmpty v-else description="暂无条码数据" />
      </div>
      <Descriptions :data="barcodeData">
        <template #content>
          <ElTooltip :content="barcodeData.content" placement="top">
            <span
              class="inline-block max-w-75 overflow-hidden text-ellipsis whitespace-nowrap"
            >
              {{ barcodeData.content }}
            </span>
          </ElTooltip>
        </template>
      </Descriptions>
    </div>
    <template #footer>
      <ElButton v-if="!barcodeData.content" @click="handleGenerate">
        生成
      </ElButton>
      <ElButton type="primary" @click="handlePrint">打印</ElButton>
      <ElButton @click="handleDownload">下载</ElButton>
      <ElButton @click="open = false">关闭</ElButton>
    </template>
  </ElDialog>

  <!-- 模板打印（HiPrint 打印模板）：条码配置绑定了打印模板时，「打印」走这里 -->
  <BizPrintDialog ref="templatePrintRef" title="MES 仓储条码" />
</template>
