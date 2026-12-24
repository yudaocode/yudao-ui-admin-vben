<!-- 表单构建页 -->
<script setup lang="ts">
// oxlint-disable no-useless-escape
import type { Options, Rule } from '@form-create/ant-design-vue';

import { onMounted, ref, shallowRef, unref } from 'vue';

import { Page, useVbenModal } from '@vben/common-ui';
import { isString } from '@vben/utils';

import formCreate from '@form-create/ant-design-vue';
import FcDesigner from '@form-create/antd-designer';
import { useClipboard } from '@vueuse/core';
import { Button, message } from 'ant-design-vue';
import hljs from 'highlight.js';
import xml from 'highlight.js/lib/languages/java';
import json from 'highlight.js/lib/languages/json';

import { useFormCreateDesigner } from '#/components/form-create';
import { useFcDesigner } from '#/plugins/form-create/designer';

import 'highlight.js/styles/github.css';

defineOptions({ name: 'InfraBuild' });

useFcDesigner(); // 按需安装表单设计器，需在渲染设计器之前

const [Modal, modalApi] = useVbenModal();

const designer = ref<InstanceType<typeof FcDesigner>>(); // 表单设计器

const designerConfig = ref({
  switchType: [], // 是否可以切换组件类型,或者可以相互切换的字段
  autoActive: true, // 是否自动选中拖入的组件
  useTemplate: false, // 是否生成 Vue 语法的模板组件
  formOptions: {
    form: {
      labelWidth: '100px', // 设置默认的 label 宽度为 100px
    },
  }, // 定义表单配置默认值
  fieldReadonly: false, // 配置field是否可以编辑
  hiddenDragMenu: false, // 隐藏拖拽操作按钮
  hiddenDragBtn: false, // 隐藏拖拽按钮
  hiddenMenu: [], // 隐藏部分菜单
  hiddenItem: [], // 隐藏部分组件
  hiddenItemConfig: {}, // 隐藏组件的部分配置项
  disabledItemConfig: {}, // 禁用组件的部分配置项
  showSaveBtn: false, // 是否显示保存按钮
  showConfig: true, // 是否显示右侧的配置界面
  showBaseForm: true, // 是否显示组件的基础配置表单
  showControl: true, // 是否显示组件联动
  showPropsForm: true, // 是否显示组件的属性配置表单
  showEventForm: true, // 是否显示组件的事件配置表单
  showValidateForm: true, // 是否显示组件的验证配置表单
  showFormConfig: true, // 是否显示表单配置
  showInputData: true, // 是否显示录入按钮
  showDevice: true, // 是否显示多端适配选项
  appendConfigData: [], // 定义渲染规则所需的formData
}); // 表单设计器配置

const dialogVisible = ref(false);
const dialogTitle = ref('');
const formType = ref(-1); // 表单的类型：0 - 生成 JSON；1 - 生成 Options；2 - 生成组件
const formData = shallowRef<Options | Rule[] | string>('');
useFormCreateDesigner(designer); // 表单设计器增强

/** 打开弹窗 */
function openModel(title: string) {
  dialogVisible.value = true;
  dialogTitle.value = title;
  modalApi.open();
}

/** 生成 JSON */
function showJson() {
  if (!designer.value) {
    return;
  }
  openModel('生成 JSON');
  formType.value = 0;
  formData.value = designer.value.getRule();
}

/** 生成 Options */
function showOption() {
  if (!designer.value) {
    return;
  }
  openModel('生成 Options');
  formType.value = 1;
  formData.value = designer.value.getOption();
}

/** 生成组件 */
function showTemplate() {
  if (!designer.value) {
    return;
  }
  openModel('生成组件');
  formType.value = 2;
  formData.value = makeTemplate(
    designer.value.getRule(),
    designer.value.getOption(),
  );
}

/** 拼接组件模板代码 */
function makeTemplate(rule: Rule[], opt: Options) {
  return `<template>
    <form-create
      v-model:api="fApi"
      :rule="rule"
      :option="option"
      @submit="onSubmit"
    ></form-create>
  </template>
  <script setup lang=ts>
    const faps = ref(null)
    const rule = ref('')
    const option = ref('')
    const init = () => {
      rule.value = formCreate.parseJson('${formCreate.toJson(rule).replaceAll('\\', String.raw`\\`)}')
      option.value = formCreate.parseJson('${JSON.stringify(opt, null, 2)}')
    }
    const onSubmit = (formData) => {
      //todo 提交表单
    }
    init()
  <\/script>`;
}

/** 复制代码 */
async function copy(text: Options | Rule[] | string) {
  const textToCopy = JSON.stringify(text, null, 2);
  const { copy, copied, isSupported } = useClipboard({ source: textToCopy });
  if (isSupported) {
    await copy();
    if (unref(copied)) {
      message.success('复制成功');
    }
  } else {
    message.error('复制失败');
  }
}

/** 代码高亮 */
function highlightedCode(code: Options | Rule[] | string) {
  // 处理语言和代码
  let language = 'json';
  if (formType.value === 2) {
    language = 'xml';
  }
  if (!isString(code)) {
    code = JSON.stringify(code, null, 2);
  }
  // 高亮
  const result = hljs.highlight(code, { language, ignoreIllegals: true });
  return result.value || '&nbsp;';
}

/** 初始化 */
onMounted(async () => {
  // 注册代码高亮的各种语言
  hljs.registerLanguage('xml', xml);
  hljs.registerLanguage('json', json);
});
</script>

<template>
  <Page auto-content-height>
    <FcDesigner ref="designer" height="90vh" :config="designerConfig">
      <template #handle>
        <Button size="small" type="primary" ghost @click="showJson">
          生成JSON
        </Button>
        <Button size="small" type="primary" ghost @click="showOption">
          生成Options
        </Button>
        <Button size="small" type="primary" ghost @click="showTemplate">
          生成组件
        </Button>
      </template>
    </FcDesigner>

    <!-- 弹窗：表单预览 -->
    <Modal :title="dialogTitle" :footer="false" :fullscreen-button="false">
      <div class="infra-build-code">
        <Button style="float: right" @click="copy(formData)"> 复制 </Button>
        <div>
          <pre><code v-dompurify-html="highlightedCode(formData)" class="hljs"></code></pre>
        </div>
      </div>
    </Modal>
  </Page>
</template>

<style>
/* 高亮标签由 v-html 注入，不能使用 scoped */
html.dark .infra-build-code .hljs {
  color: hsl(var(--foreground));
  background: hsl(var(--muted));
}

html.dark .infra-build-code .hljs-attr,
html.dark .infra-build-code .hljs-attribute,
html.dark .infra-build-code .hljs-name,
html.dark .infra-build-code .hljs-tag {
  color: #7ee787;
}

html.dark .infra-build-code .hljs-string,
html.dark .infra-build-code .hljs-regexp {
  color: #a5d6ff;
}

html.dark .infra-build-code .hljs-number,
html.dark .infra-build-code .hljs-literal,
html.dark .infra-build-code .hljs-keyword,
html.dark .infra-build-code .hljs-meta,
html.dark .infra-build-code .hljs-operator,
html.dark .infra-build-code .hljs-variable {
  color: #79c0ff;
}

html.dark .infra-build-code .hljs-title {
  color: #d2a8ff;
}
</style>
